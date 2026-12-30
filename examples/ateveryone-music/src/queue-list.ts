// For action rows to take actions
import 'ateveryone/builders';
import {
  ActionRowBuilder,
  type ButtonBuilder,
  type StringSelectMenuBuilder,
} from '@discordjs/builders';
import { Command, StringSelect, View } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { InVoiceChat } from './in-voice-chat.ts';
import { queues } from './queue.ts';

export class ShowQueue extends Command {
  name = 'queue';
  description = 'See what is next, and take songs out';
  override contexts = [InteractionContextType.Guild];
  override middlewares = [InVoiceChat];
  override actions = [QueueList];

  async run(interaction: Command.Interaction<ShowQueue>) {
    await QueueList.reply(interaction, { page: 0 });
  }
}

export class QueueList extends View {
  id = 'queue';
  override state = { page: Number };
  override actions = [RemoveSong];

  async render(interaction: View.Interaction<QueueList>, state: View.State<QueueList>) {
    const [playing, ...next] = queues.get(interaction.guild!.id)?.songs ?? [];
    const flags = MessageFlags.Ephemeral;
    if (!playing) return { content: 'Nothing is playing', components: [], flags };

    const now = `Playing **${playing.track.title}** by ${playing.track.user.name}`;
    if (!next.length) return { content: now, components: [], flags };

    // Songs play and are taken out, so the page can be gone
    const pages = Math.ceil(next.length / 10);
    const page = Math.min(state.page, pages - 1);
    const shown = next.slice(page * 10, page * 10 + 10);

    const menu = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      RemoveSong.with(
        { page },
        {
          choices: shown.map(({ id, track }) => ({
            label: track.title.slice(0, 100),
            value: String(id),
          })),
        },
      ),
    );
    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      QueueList.with({ page: page - 1 }, { label: 'Back', disabled: page === 0 }),
      QueueList.with({ page: page + 1 }, { label: 'Next', disabled: page + 1 === pages }),
    );

    const list = shown.map(({ track }, index) =>
      `${page * 10 + index + 1}. ${track.title} by ${track.user.name}`.slice(0, 150),
    );
    return {
      content: [now, ...list, `-# ${next.length} in the queue`].join('\n'),
      components: pages > 1 ? [menu, buttons] : [menu],
      flags,
    };
  }
}

export class RemoveSong extends StringSelect {
  id = 'remove-song';
  override placeholder = 'Take a song out';
  override state = { page: Number };
  override middlewares = [InVoiceChat];
  // Those of the queue are given when it is sent
  choices = [];

  async run(
    interaction: StringSelect.Interaction<RemoveSong>,
    [id]: string[],
    { page }: StringSelect.State<RemoveSong>,
  ) {
    queues.get(interaction.guild.id)?.remove(Number(id));
    await QueueList.update(interaction, { page });
  }
}
