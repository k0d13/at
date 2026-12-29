import { type AutocompleteInteraction, type CommandInteraction, Payload } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';
import type { BaseOption } from './options/base-option.js';

export namespace Command {
  /** What `run` is given, for a command to say with its own class. */
  export type Interaction<Self extends Command> = CommandInteraction & BaseCommand.Proof<Self>;

  /** The options `run` is given, keyed like `options`. */
  export type Options<Self extends Command> = {
    [Key in keyof Self['options']]: BaseOption.Value<Self['options'][Key]>;
  };
}

/**
 * A slash command.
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
   * What can be filled in. Each key is what the option is called, unless it has a `name`.
   *
   * Required ones are registered first, as Discord needs.
   */
  readonly options: Record<string, BaseOption> = {};

  toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody {
    const options = Object.entries(this.options)
      // Discord turns away required options that come after optional ones
      .sort(([, a], [, b]) => Number(b.required) - Number(a.required))
      .map(([name, option]) => option['~write'](name));

    return Payload.write<any>({
      type: this.type,
      name: this.name,
      description: this.description,
      options,
      ...this['~settings'],
    });
  }

  /** Answer a use of the command, with what was filled in. */
  abstract run(interaction: CommandInteraction, options: Record<string, unknown>): unknown;

  async '~handle'(interaction: CommandInteraction) {
    const options = Object.entries(this.options).map(([key, { name = key, type, required }]) => [
      key,
      interaction.options.get(name, type, required),
    ]);
    await this.run(interaction, Object.fromEntries(options));
  }

  async '~autocomplete'(interaction: AutocompleteInteraction) {
    const { focused } = interaction.options;
    if (!focused) return;

    const [, option] =
      Object.entries(this.options).find(([key, { name = key }]) => name === focused.name) ?? [];
    await option?.['~autocomplete'](interaction, String(focused.value));
  }
}
