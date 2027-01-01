// Let Discord.js action rows accept framework actions
import 'ateveryone/builders';
import {
  ActionRowBuilder,
  type ButtonBuilder,
  type StringSelectMenuBuilder,
} from '@discordjs/builders';
import { Command, GuildOnly, StringSelect, View } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { InVoiceChat } from '../in-voice-chat.ts';
import { queues } from '../queue.ts';

export class ShowQueue extends Command {
  name = 'queue';
  description = 'View the queue or remove a song';
  override contexts = [InteractionContextType.Guild] as const;
  override middlewares = [InVoiceChat];
  override actions = [QueueList];

  async run(interaction: Command.Interaction<ShowQueue>) {
    await QueueList.send(interaction, { page: 0 });
  }
}

export class QueueList extends View {
  id = 'queue';
  override state = { page: Number };
  override middlewares = [GuildOnly];
  override actions = [RemoveSong];

  async render(state: View.State<QueueList>, interaction: View.Interaction<QueueList>) {
    const [playing, ...next] = queues.get(interaction.guild.id)?.songs ?? [];
    const flags = MessageFlags.Ephemeral;
    if (!playing) return { content: 'Nothing is playing right now.', components: [], flags };

    const now = `Now playing **${playing.track.title}** by ${playing.track.user.name}`;
    if (!next.length) return { content: now, components: [], flags };

    // Removing or playing songs can reduce the page count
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
      QueueList.with({ page: page - 1 }, { label: 'Previous', disabled: page === 0 }),
      QueueList.with({ page: page + 1 }, { label: 'Next', disabled: page + 1 === pages }),
    );

    const list = shown.map(({ track }, index) =>
      `${page * 10 + index + 1}. ${track.title} by ${track.user.name}`.slice(0, 150),
    );
    return {
      content: [now, ...list, `-# ${next.length} queued`].join('\n'),
      components: pages > 1 ? [menu, buttons] : [menu],
      flags,
    };
  }
}

export class RemoveSong extends StringSelect {
  id = 'remove-song';
  override placeholder = 'Remove a song';
  override state = { page: Number };
  override middlewares = [InVoiceChat];
  // Populate the choices from the current queue when rendering the menu
  choices = [];

  async run(
    interaction: StringSelect.Interaction<RemoveSong>,
    [id]: StringSelect.Values<RemoveSong>,
    { page }: StringSelect.State<RemoveSong>,
  ) {
    queues.get(interaction.guild.id)?.remove(Number(id));
    await QueueList.update(interaction, { page });
  }
}
