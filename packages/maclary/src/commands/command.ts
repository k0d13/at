import { type AutocompleteInteraction, type CommandInteraction, Payload } from 'bitzer';
import {
  ApplicationCommandType,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';
import type { Option } from './options/option.js';

export namespace Command {
  // What run is given, for a command to say with its own class
  export type Interaction<C extends Command> = CommandInteraction & BaseCommand.Proof<C>;
  export type Options<C extends Command> = {
    [K in keyof C['options']]: Option.Value<C['options'][K]>;
  };
}

export abstract class Command extends BaseCommand {
  readonly type = ApplicationCommandType.ChatInput;
  abstract readonly description: string;
  readonly options: Record<string, Option> = {};

  toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody {
    const options = Object.entries(this.options)
      // Discord turns away required options that come after optional ones
      .sort(([, a], [, b]) => Number(b.required) - Number(a.required))
      .map(([name, option]) => ({ ...option.toJSON(), name: option.name ?? name }));

    return Payload.write<any>({
      type: this.type,
      name: this.name,
      description: this.description,
      options,
      ...this['~settings'],
    });
  }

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
