import {
  type APIApplicationCommandInteractionDataBasicOption,
  type APIApplicationCommandInteractionDataOption,
  type APIAttachment,
  ApplicationCommandOptionType,
} from 'discord-api-types/v10';
import type { Payload } from '#/utils/payload.js';
import type { PartialChannel } from '../channel.js';
import type { PartialRole } from '../role.js';
import type { User } from '../user.js';
import type { Resolved } from './resolved.js';

export namespace CommandOptions {
  // What each type of option gives
  export interface Types {
    [ApplicationCommandOptionType.String]: string;
    [ApplicationCommandOptionType.Integer]: number;
    [ApplicationCommandOptionType.Number]: number;
    [ApplicationCommandOptionType.Boolean]: boolean;
    [ApplicationCommandOptionType.User]: User;
    [ApplicationCommandOptionType.Role]: PartialRole;
    [ApplicationCommandOptionType.Channel]: PartialChannel;
    [ApplicationCommandOptionType.Mentionable]: User | PartialRole;
    [ApplicationCommandOptionType.Attachment]: Payload.Read<APIAttachment>;
  }
}

export class CommandOptions {
  readonly group: string | undefined;
  readonly subcommand: string | undefined;
  readonly '~data': readonly APIApplicationCommandInteractionDataBasicOption[];
  readonly '~resolved': Resolved;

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
    this['~resolved'] = resolved;
  }

  // The option being typed, when autocompleting
  get focused() {
    return this['~data'].find((option) => 'focused' in option && option.focused);
  }

  get<T extends keyof CommandOptions.Types>(
    name: string,
    type: T,
    required: true,
  ): CommandOptions.Types[T];
  get<T extends keyof CommandOptions.Types>(
    name: string,
    type: T,
    required?: boolean,
  ): CommandOptions.Types[T] | undefined;

  get(name: string, type: keyof CommandOptions.Types, required = false) {
    const option = this['~data'].find((option) => option.name === name);
    if (!option) {
      if (required) throw new Error(`Missing command option: ${name}`);

      return undefined;
    }

    if (option.type !== type) {
      const actual = ApplicationCommandOptionType[option.type];
      throw new TypeError(
        `Command option ${name} is of type ${actual}, not ${ApplicationCommandOptionType[type]}`,
      );
    }

    switch (option.type) {
      case ApplicationCommandOptionType.User:
        return this['~resolved'].user(option.value);
      case ApplicationCommandOptionType.Role:
        return this['~resolved'].role(option.value);
      case ApplicationCommandOptionType.Channel:
        return this['~resolved'].channel(option.value);
      case ApplicationCommandOptionType.Mentionable:
        return this['~resolved'].user(option.value) ?? this['~resolved'].role(option.value);
      case ApplicationCommandOptionType.Attachment:
        return this['~resolved'].attachment(option.value);
      default:
        return option.value;
    }
  }

  member(name: string) {
    const option = this['~data'].find((option) => option.name === name);
    return option && this['~resolved'].member(String(option.value));
  }
}
