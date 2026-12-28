import type { RepliableInteraction } from 'bitzer';
import { MessageFlags } from 'discord-api-types/v10';
import { Extension } from 'maclary';

declare module 'maclary' {
  // How many seconds someone has to wait before using it again. Groups do not have one
  interface Command {
    readonly cooldown?: number;
  }
  interface UserCommand {
    readonly cooldown?: number;
  }
  interface MessageCommand {
    readonly cooldown?: number;
  }
  interface Action {
    readonly cooldown?: number;
  }
}

export namespace Cooldowns {
  export interface Store {
    // Starts a cooldown, or if there is one already, leaves it and gives when it ends. This is one
    // step so that two uses at once cannot both start it
    start(key: string, seconds: number): Promise<Date | undefined>;
  }

  export interface Options {
    store: Store;
    // What to say to someone who has to wait. Only they see it if it is a string
    reply?: (interaction: RepliableInteraction, end: Date) => RepliableInteraction.ReplyOptions;
  }
}

export class Cooldowns extends Extension {
  readonly #options: Cooldowns.Options;

  constructor(options: Cooldowns.Options) {
    super();
    this.#options = options;
  }

  override async wrap(
    interaction: RepliableInteraction,
    target: Extension.Target,
    next: () => Promise<void>,
  ) {
    if (!target.cooldown) return next();

    // By its full name, as subcommands of different groups can share one
    const name = interaction.isCommand()
      ? [
          interaction.commandType,
          interaction.commandName,
          interaction.options.group,
          interaction.options.subcommand,
        ]
      : ['id' in target && target.id];
    const key = [...name, interaction.user.id].filter(Boolean).join(':');
    const end = await this.#options.store.start(key, target.cooldown);
    if (!end) return next();

    const reply =
      this.#options.reply?.(interaction, end) ??
      `You can use this again <t:${Math.ceil(end.getTime() / 1000)}:R>`;
    await interaction.reply(
      typeof reply === 'string' ? { content: reply, flags: MessageFlags.Ephemeral } : reply,
    );
  }
}
