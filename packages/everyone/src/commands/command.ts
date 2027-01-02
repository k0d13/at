import { type AutocompleteInteraction, type ChatInputCommandInteraction, Payload } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';
import type { BaseOption } from './options/base-option.js';

export namespace Command {
  /** Interaction passed to `run`, including properties guaranteed by middleware and `contexts`. */
  export type Interaction<Self extends Command> = ChatInputCommandInteraction &
    BaseCommand.Proof<Self>;

  /** Values passed to `run`, keyed by the command's `options` declaration. */
  export type Options<Self extends Command> = {
    [Key in keyof Self['options']]: BaseOption.Value<Self['options'][Key]>;
  };
}

/**
 * A chat input command with typed options.
 *
 * @example
 * ```ts
 * class Hug extends Command {
 *   name = 'hug';
 *   description = 'Hug someone';
 *   override options = { who: new UserOption({ description: 'Who to hug', required: true }) };
 *
 *   async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
 *     await interaction.reply(`${interaction.user} hugs ${who}`);
 *   }
 * }
 * ```
 */
export abstract class Command extends BaseCommand {
  readonly type = ApplicationCommandType.ChatInput;
  abstract readonly description: string;

  /**
   * Chat input command options. Each key supplies the default option name. Registration places required
   * options before optional ones.
   */
  readonly options: Record<string, BaseOption> = {};

  toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody {
    const options = Object.entries(this.options)
      .sort(([, a], [, b]) => Number(b.required) - Number(a.required))
      .map(([name, option]) => option[' write'](name));

    return Payload.write<any>({
      type: this.type,
      name: this.name,
      description: this.description,
      options,
      ...this[' settings'],
    });
  }

  /** Handles a chat input command with the submitted option values. */
  abstract run(interaction: ChatInputCommandInteraction, options: Record<string, unknown>): unknown;

  async ' handle'(interaction: ChatInputCommandInteraction) {
    const options = Object.entries(this.options).map(([key, { name = key, type, required }]) => [
      key,
      interaction.options[' get'](name, type, required),
    ]);
    await this.run(interaction, Object.fromEntries(options));
  }

  async ' autocomplete'(interaction: AutocompleteInteraction) {
    const { focused } = interaction.options;
    if (!focused) return;

    const [, option] =
      Object.entries(this.options).find(([key, { name = key }]) => name === focused.name) ?? [];
    await option?.[' autocomplete'](interaction, String(focused.value));
  }
}
