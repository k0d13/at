import { ApplicationCommandType, InteractionType, type Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { AlreadyRespondedError } from '#/errors/already-responded-error.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { BaseSnowflake } from '../base-snowflake.js';
import type { Channel } from '../channels/channel.js';
import { Entitlement } from '../entitlement.js';
import { type GuildMember, PartialGuildMember } from '../guild-member.js';
import { type Guild, PartialGuild } from '../guild.js';
import type { User } from '../user.js';
import type { AutocompleteInteraction } from './autocomplete-interaction.js';
import type { ChatInputCommandInteraction } from './chat-input-command-interaction.js';
import type { CommandInteraction } from './command-interaction.js';
import type { Interaction } from './interaction.js';
import type { MessageCommandInteraction } from './message-command-interaction.js';
import type { MessageComponentInteraction } from './message-component-interaction.js';
import type { ModalSubmitInteraction } from './modal-submit-interaction.js';
import type { RepliableInteraction } from './repliable-interaction.js';
import type { UserCommandInteraction } from './user-command-interaction.js';

export namespace BaseInteraction {
  /** What an interaction was for, safe to log. */
  export interface Summary {
    id: Snowflake;
    type: string;
    /** Command name, for a command or autocomplete request. */
    command: string | undefined;
    /** Custom ID, for a component or modal. */
    customId: string | undefined;
    userId: Snowflake;
    guildId: Snowflake | undefined;
    channelId: Snowflake | undefined;
    /** Milliseconds since Discord created the interaction. An initial response is due within 3,000. */
    age: number;
  }
}

/** Properties shared by all interaction types. */
export abstract class BaseInteraction<
  Data extends Interaction.Data = Interaction.Data,
> extends BaseSnowflake<Data> {
  readonly user: User;

  /**
   * Guild where the interaction occurred. Partial unless cached and `undefined` outside a guild.
   */
  readonly guild: Guild | PartialGuild | undefined;
  readonly member: GuildMember | PartialGuildMember | undefined;
  readonly #responded = Promise.withResolvers<void>();
  #response?: Promise<unknown>;

  constructor(client: Client, data: Data) {
    super(client, data);
    // Guild interactions carry the user on the member. Direct messages carry the user directly
    this.user = client.users['~cache'].add((data.member?.user ?? data.user)!);
    if (!data.guild_id) return;

    this.guild = client.guilds['~get']({ id: data.guild_id, features: data.guild?.features });
    if (!data.member) return;

    this.member = this.guild.complete()
      ? this.guild.members['~cache'].add(data.member)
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

  /** User or guild ID for each installation type that authorised the interaction. */
  get authorizingIntegrationOwners() {
    return this['~data'].authorizing_integration_owners;
  }

  /** Largest attachment the bot can upload in a response, in bytes. */
  get attachmentSizeLimit() {
    return this['~data'].attachment_size_limit;
  }

  /** Channel where the interaction occurred. */
  get channel() {
    const data = this['~data'].channel;
    if (!data) return undefined;
    const channel = this.client.channels['~get']({ ...data, guild_id: this.guild?.id });
    return channel as Channel.Text;
  }

  get entitlements() {
    return this['~data'].entitlements.map((data) => new Entitlement(this.client, data));
  }

  /** Bot permissions in the interaction's channel. */
  get appPermissions() {
    return new PermissionsBitField(BigInt(this['~data'].app_permissions));
  }

  /** Caller's channel permissions, or `undefined` outside a guild. */
  get memberPermissions() {
    const permissions = this['~data'].member?.permissions;
    return permissions ? new PermissionsBitField(BigInt(permissions)) : undefined;
  }

  /** Narrows the interaction to a chat input or context menu command. */
  isCommand(): this is CommandInteraction {
    return this.type === InteractionType.ApplicationCommand;
  }

  /** Narrows the interaction to a chat input command. */
  isChatInputCommand(): this is ChatInputCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.ChatInput;
  }

  /** Narrows the interaction to a user context menu command. */
  isUserCommand(): this is UserCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.User;
  }

  /** Narrows the interaction to a message context menu command. */
  isMessageCommand(): this is MessageCommandInteraction {
    return this.isCommand() && this.commandType === ApplicationCommandType.Message;
  }

  /** Narrows the interaction to an autocomplete request. */
  isAutocomplete(): this is AutocompleteInteraction {
    return this.type === InteractionType.ApplicationCommandAutocomplete;
  }

  /** Narrows the interaction to a button, select menu or other message component. */
  isMessageComponent(): this is MessageComponentInteraction {
    return this.type === InteractionType.MessageComponent;
  }

  /** Narrows the interaction to a modal submission. */
  isModalSubmit(): this is ModalSubmitInteraction {
    return this.type === InteractionType.ModalSubmit;
  }

  /** Whether the interaction supports message replies. Autocomplete only accepts choices. */
  isRepliable(): this is RepliableInteraction {
    return !this.isAutocomplete();
  }

  /** Whether the initial response has been sent or is in progress. */
  get responded() {
    return this.#response !== undefined;
  }

  // Carried by errors. Leaves out the token and anything the user typed
  get '~summary'(): BaseInteraction.Summary {
    const data = this['~data'].data as { name?: string; custom_id?: string } | undefined;
    return {
      id: this.id,
      type: InteractionType[this.type],
      command: data?.name,
      customId: data?.custom_id,
      userId: this.user.id,
      guildId: this.guild?.id,
      channelId: this['~data'].channel?.id,
      age: Date.now() - this.createdAt.getTime(),
    };
  }

  // Plugins can wait for Discord to accept the initial response
  get '~responded'() {
    return this.#responded.promise;
  }

  // Track the in-flight response even when the handler does not await it
  get '~response'() {
    return this.#response;
  }

  async '~respond'<Result>(send: () => Promise<Result>) {
    if (this.#response) throw new AlreadyRespondedError({ interaction: this['~summary'] });

    const response = send();
    this.#response = response;
    try {
      const result = await response;
      this.#responded.resolve();
      return result;
    } catch (error) {
      // Discord rejected the response, so another initial response is still possible
      this.#response = undefined;
      throw error;
    }
  }
}
