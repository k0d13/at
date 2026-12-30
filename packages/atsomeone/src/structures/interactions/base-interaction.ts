import { ApplicationCommandType, InteractionType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { BaseSnowflake } from '../base-snowflake.js';
import type { Channel } from '../channels/channel.js';
import { Entitlement } from '../entitlement.js';
import { type GuildMember, PartialGuildMember } from '../guild-member.js';
import { type Guild, PartialGuild } from '../guild.js';
import type { User } from '../user.js';
import type { AutocompleteInteraction } from './autocomplete-interaction.js';
import type { CommandInteraction } from './command-interaction.js';
import type { ComponentInteraction } from './component-interaction.js';
import type { Interaction } from './interaction.js';
import type { MessageCommandInteraction } from './message-command-interaction.js';
import type { ModalInteraction } from './modal-interaction.js';
import type { RepliableInteraction } from './repliable-interaction.js';
import type { SlashCommandInteraction } from './slash-command-interaction.js';
import type { UserCommandInteraction } from './user-command-interaction.js';

/** What every kind of interaction has. */
export abstract class BaseInteraction<
  Data extends Interaction.Data = Interaction.Data,
> extends BaseSnowflake<Data> {
  readonly user: User;

  /** Undefined outside a guild, and partial unless cached. */
  readonly guild: Guild | PartialGuild | undefined;
  readonly member: GuildMember | PartialGuildMember | undefined;
  readonly #responded = Promise.withResolvers<void>();
  #response?: Promise<unknown>;

  constructor(client: Client, data: Data) {
    super(client, data);
    // In a guild the user is only on the member, and in a DM there is no member
    this.user = client.users['~add']((data.member?.user ?? data.user)!);
    if (!data.guild_id) return;

    this.guild = client.guilds['~get']({ id: data.guild_id, features: data.guild?.features });
    if (!data.member) return;

    this.member = this.guild.complete()
      ? this.guild.members['~add'](data.member)
      : new PartialGuildMember(client, data.member, this.guild);
  }

  get type(): Data['type'] {
    return this['~data'].type;
  }
  get token() {
    return this['~data'].token;
  }
  get applicationId() {
    return this['~data'].application_id;
  }
  get locale() {
    return this['~data'].locale;
  }
  get guildLocale() {
    return this['~data'].guild_locale;
  }
  get context() {
    return this['~data'].context;
  }

  /** Where it was used, so somewhere with messages. */
  get channel() {
    const data = this['~data'].channel;
    if (!data) return undefined;
    const channel = this.client.channels['~get']({ ...data, guild_id: this.guild?.id });
    return channel as Channel.Text;
  }

  get entitlements() {
    return this['~data'].entitlements.map((data) => new Entitlement(this.client, data));
  }

  /** What the client can do in the channel it was used in. */
  get appPermissions() {
    return new PermissionsBitField(BigInt(this['~data'].app_permissions));
  }

  /** Undefined outside a guild. */
  get memberPermissions() {
    const permissions = this['~data'].member?.permissions;
    return permissions ? new PermissionsBitField(BigInt(permissions)) : undefined;
  }

  /** Check whether this is a slash, user or message command. */
  isCommand(): this is CommandInteraction {
    return this.type === InteractionType.ApplicationCommand;
  }

  /** Check whether this is a slash command. */
  isSlashCommand(): this is SlashCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.ChatInput;
  }

  /** Check whether this is a command used by right clicking a user. */
  isUserCommand(): this is UserCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.User;
  }

  /** Check whether this is a command used by right clicking a message. */
  isMessageCommand(): this is MessageCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.Message;
  }

  /** Check whether this is a command option being typed. */
  isAutocomplete(): this is AutocompleteInteraction {
    return this.type === InteractionType.ApplicationCommandAutocomplete;
  }

  /** Check whether this is from a button, select menu or other component. */
  isComponent(): this is ComponentInteraction {
    return this.type === InteractionType.MessageComponent;
  }

  /** Check whether this is a submitted modal. */
  isModal(): this is ModalInteraction {
    return this.type === InteractionType.ModalSubmit;
  }

  /** Check whether this can be replied to, as all but autocomplete can. */
  isRepliable(): this is RepliableInteraction {
    return !this.isAutocomplete();
  }

  /** Whether a first response has been sent, or is being sent. */
  get responded() {
    return this.#response !== undefined;
  }

  // Resolves once Discord has the first response, for plugins that have to wait for it
  get '~responded'() {
    return this.#responded.promise;
  }

  // The first response while it is sending, so one nobody awaited is not lost
  get '~response'() {
    return this.#response;
  }

  async '~respond'<Result>(send: () => Promise<Result>) {
    if (this.#response) throw new Error('This interaction has already been responded to');

    const response = send();
    this.#response = response;
    try {
      const result = await response;
      this.#responded.resolve();
      return result;
    } catch (error) {
      // Discord did not take it, so another can still be sent
      this.#response = undefined;
      throw error;
    }
  }
}
