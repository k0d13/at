import {
  type APIApplicationCommandInteractionDataBasicOption,
  type APIApplicationCommandInteractionDataOption,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';
import { MissingOptionError } from '#/errors/missing-option-error.js';
import { WrongOptionTypeError } from '#/errors/wrong-option-type-error.js';
import type { Attachment } from '../attachment.js';
import type { Channel } from '../channels/channel.js';
import type { PartialRole } from '../role.js';
import type { User } from '../user.js';
import type { Resolved } from './resolved.js';

export namespace CommandOptions {
  /** Maps chat input command option types to their resolved values. */
  export interface Types {
    [ApplicationCommandOptionType.String]: string;
    [ApplicationCommandOptionType.Integer]: number;
    [ApplicationCommandOptionType.Number]: number;
    [ApplicationCommandOptionType.Boolean]: boolean;
    [ApplicationCommandOptionType.User]: User;
    [ApplicationCommandOptionType.Role]: PartialRole;
    [ApplicationCommandOptionType.Channel]: Channel;
    [ApplicationCommandOptionType.Mentionable]: User | PartialRole;
    [ApplicationCommandOptionType.Attachment]: Attachment;
  }
}

/** Chat input command options scoped to the selected subcommand, if any. */
export class CommandOptions {
  readonly group: string | undefined;
  readonly subcommand: string | undefined;
  readonly '~data': readonly APIApplicationCommandInteractionDataBasicOption[];
  readonly #resolved: Resolved;

  constructor(data: readonly APIApplicationCommandInteractionDataOption[], resolved: Resolved) {
    let [first] = data;
    if (first?.type === ApplicationCommandOptionType.SubcommandGroup) {
      this.group = first.name;
      data = first.options;
      [first] = data;
    }

    if (first?.type === ApplicationCommandOptionType.Subcommand) {
      this.subcommand = first.name;
      data = first.options ?? [];
    }

    this['~data'] = data as readonly APIApplicationCommandInteractionDataBasicOption[];
    this.#resolved = resolved;
  }

  /** Option currently being edited during autocomplete. */
  get focused() {
    return this['~data'].find((option) => 'focused' in option && option.focused);
  }

  /**
   * Returns a required option by name.
   *
   * @throws If the option is absent or has a different type.
   */
  get<Type extends keyof CommandOptions.Types>(
    name: string,
    type: Type,
    required: true,
  ): CommandOptions.Types[Type];
  /**
   * Returns an option by name, or `undefined` if omitted.
   *
   * @throws If the option has a different type.
   */
  get<Type extends keyof CommandOptions.Types>(
    name: string,
    type: Type,
    required?: boolean,
  ): CommandOptions.Types[Type] | undefined;

  get(name: string, type: keyof CommandOptions.Types, required = false) {
    const option = this['~data'].find((option) => option.name === name);
    if (!option) {
      if (required)
        throw new MissingOptionError({
          option: name,
          given: this['~data'].map((option) => option.name),
        });

      return undefined;
    }

    if (option.type !== type) {
      const actual = ApplicationCommandOptionType[option.type];
      throw new WrongOptionTypeError({
        option: name,
        actual,
        expected: ApplicationCommandOptionType[type],
      });
    }

    switch (option.type) {
      case ApplicationCommandOptionType.User:
        return this.#resolved.user(option.value);
      case ApplicationCommandOptionType.Role:
        return this.#resolved.role(option.value);
      case ApplicationCommandOptionType.Channel:
        return this.#resolved.channel(option.value);
      case ApplicationCommandOptionType.Mentionable:
        return this.#resolved.user(option.value) ?? this.#resolved.role(option.value);
      case ApplicationCommandOptionType.Attachment:
        return this.#resolved.attachment(option.value);
      default:
        return option.value;
    }
  }

  /**
   * Returns the guild member for a user option, or `undefined` if the option or member data is
   * absent.
   */
  member(name: string) {
    const option = this['~data'].find((option) => option.name === name);
    return option && this.#resolved.member(String(option.value));
  }
}
