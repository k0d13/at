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

  /** Resolved value of an option, which can be `undefined` unless the option is required. */
  export type Value<Type extends keyof Types, IsRequired extends boolean> = IsRequired extends true
    ? Types[Type]
    : Types[Type] | undefined;
}

/**
 * Chat input command options scoped to the selected subcommand, if any.
 *
 * Each method returns `undefined` if the option was left out, or throws if `required` is `true`. It
 * also throws if the option is of another type.
 */
export class CommandOptions {
  readonly group: string | undefined;
  readonly subcommand: string | undefined;
  readonly #data: readonly APIApplicationCommandInteractionDataBasicOption[];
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

    this.#data = data as readonly APIApplicationCommandInteractionDataBasicOption[];
    this.#resolved = resolved;
  }

  /** Option currently being edited during autocomplete. */
  get focused() {
    return this.#data.find((option) => 'focused' in option && option.focused);
  }

  /** Returns the text of a string option. */
  getString<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.String, required);
  }

  /** Returns the value of an integer option. */
  getInteger<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Integer, required);
  }

  /** Returns the value of a number option. */
  getNumber<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Number, required);
  }

  /** Returns the value of a boolean option. */
  getBoolean<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Boolean, required);
  }

  /** Returns the user from a user option. */
  getUser<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.User, required);
  }

  /**
   * Returns the guild member for a user option, or `undefined` if the option or member data is
   * absent.
   */
  getMember(name: string) {
    const option = this.#data.find((option) => option.name === name);
    return option && this.#resolved.member(String(option.value));
  }

  /** Returns the role from a role option. */
  getRole<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Role, required);
  }

  /** Returns the channel from a channel option. */
  getChannel<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Channel, required);
  }

  /** Returns the user or role from a mentionable option. */
  getMentionable<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Mentionable, required);
  }

  /** Returns the file from an attachment option. */
  getAttachment<IsRequired extends boolean = false>(name: string, required?: IsRequired) {
    return this[' get'](name, ApplicationCommandOptionType.Attachment, required);
  }

  ' get'<Type extends keyof CommandOptions.Types, IsRequired extends boolean>(
    name: string,
    type: Type,
    required?: IsRequired,
  ): CommandOptions.Value<Type, IsRequired>;
  ' get'(name: string, type: keyof CommandOptions.Types, required = false) {
    const option = this.#data.find((option) => option.name === name);
    if (!option) {
      if (required)
        throw new MissingOptionError({
          option: name,
          given: this.#data.map((option) => option.name),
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
}
