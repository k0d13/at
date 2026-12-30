import { Collection } from '@discordjs/collection';
import type { CreateMessageOptions, EditMessageOptions } from '@discordjs/core/http-only';
import type { RawFile } from '@discordjs/rest';
import {
  type APIMessage,
  type APIMessageTopLevelComponent,
  ChannelType,
  type MessageFlags,
  type RESTGetAPIChannelMessageReactionUsersQuery,
  type RESTPostAPIChannelThreadsJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { MessageFlagsBitField } from '#/utils/bit-fields/message-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import type { TextChannel } from './channels/text-channel.js';
import type { ThreadChannel } from './channels/thread-channel.js';
import { Component } from './components/component.js';
import { Embed } from './embed.js';
import { type Emoji, PartialEmoji } from './emoji.js';
import { Poll } from './poll.js';
import { PartialSticker } from './sticker.js';
import { User } from './user.js';
import { PartialWebhook } from './webhook.js';

export namespace PartialMessage {
  /** Minimum message data, consisting of the message ID and channel ID. */
  export type Data = Pick<APIMessage, 'id' | 'channel_id'> & Partial<Message.Data>;
}

/** A message with potentially incomplete data. */
export class PartialMessage<
  Data extends PartialMessage.Data = PartialMessage.Data,
> extends BaseSnowflake<Data> {
  /** Author at the time of sending, or `undefined` if omitted by Discord. */
  readonly author: User | undefined;

  // Referenced message supplied with the reply, if available
  '~referenced': Message | undefined;

  constructor(client: Client, data: Data) {
    super(client, data);

    // Process the older message first so its author data cannot overwrite newer data on a later
    // read
    const { referenced_message, guild_id } = data;
    if (referenced_message)
      this['~referenced'] = new Message(client, { ...referenced_message, guild_id });

    // Capture the author's details as they were when the message was sent
    if (!data.author) return;

    // Webhook authors can represent arbitrary identities. Keep them out of the user cache
    this.author = data.webhook_id
      ? new User(client, data.author)
      : client.users['~add'](data.author);
  }

  get type(): Data['type'] {
    return this['~data'].type;
  }
  get content(): Data['content'] {
    return this['~data'].content;
  }

  get embeds(): Embed[] | Extract<Data['embeds'], undefined> {
    const embeds = this['~data'].embeds?.map((data) => new Embed(this.client, data));
    return embeds as Embed[] | Extract<Data['embeds'], undefined>;
  }

  get components(): Component.Of<APIMessageTopLevelComponent>[] | undefined {
    return this['~data'].components?.map((data) => Component.create(this.client, data));
  }
  get attachments(): Payload.Read<Data['attachments']> {
    return Payload.read<Data['attachments']>(this['~data'].attachments);
  }
  get stickers() {
    return this['~data'].sticker_items?.map((data) => new PartialSticker(this.client, data));
  }

  get reactions() {
    return this['~data'].reactions?.map(({ emoji, count, me }) => ({
      emoji: new PartialEmoji(this.client, emoji),
      count,
      me,
    }));
  }

  get poll() {
    const { poll } = this['~data'];
    return poll && new Poll(this.client, poll, this);
  }

  get mentionedUsers() {
    return (this['~data'].mentions ?? []).map((user) => this.client.users['~get'](user));
  }

  get mentionedRoleIds() {
    return this['~data'].mention_roles ?? [];
  }
  get mentionsEveryone(): Data['mention_everyone'] {
    return this['~data'].mention_everyone;
  }

  /** Message referenced by this reply or forward. Some replies include the full message. */
  get reference(): PartialMessage | undefined {
    if (this['~referenced']) return this['~referenced'];

    const { message_reference } = this['~data'];
    if (!message_reference?.message_id) return undefined;

    return this.client.messages['~get']({
      id: message_reference.message_id,
      channel_id: message_reference.channel_id,
      guild_id: message_reference.guild_id,
    });
  }

  /**
   * Webhook that sent the message. For interaction replies, the webhook ID is the application ID.
   */
  get webhook() {
    const id = this['~data'].webhook_id;
    return id ? new PartialWebhook(this.client, { id }) : undefined;
  }

  get pinned(): Data['pinned'] {
    return this['~data'].pinned;
  }
  get channelId() {
    return this['~data'].channel_id;
  }

  /** Guild ID, if known from the message or its source. */
  get guildId(): Data['guild_id'] {
    return this['~data'].guild_id;
  }

  /** Cached channel or a partial text channel that still supports sending messages. */
  get channel(): Channel.Text | TextChannel<undefined> {
    return this.client.channels['~getText']({
      id: this.channelId,
      guild_id: this.guildId,
    });
  }

  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  get editedAt() {
    const edited = this['~data'].edited_timestamp;
    return edited ? new Date(edited) : undefined;
  }

  /** Message URL, or `undefined` when the guild or direct message context is unknown. */
  get url() {
    const { guildId, type } = this.channel;
    const isDM = type === ChannelType.DM || type === ChannelType.GroupDM;
    const place = this.guildId ?? guildId ?? (isDM ? '@me' : undefined);
    return place && `https://discord.com/channels/${place}/${this.channelId}/${this.id}`;
  }

  /** Finds a component anywhere in the message by custom ID. */
  resolveComponent(customId: string) {
    return Component.resolve(this.components ?? [], customId);
  }

  override complete(): this is Message {
    return this instanceof Message;
  }

  /** Fetches the complete message. */
  async fetch(): Promise<Message> {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /**
   * Fetches users who reacted with this emoji, keyed by user ID. Defaults to 25 users and supports
   * up to 100 per request.
   */
  async fetchReactionUsers(emoji: Emoji.Resolvable, options: Message.ReactionUsersOptions = {}) {
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    const users = await this.client.api.channels //
      .getMessageReactions(this.channelId, this.id, identifier, options);
    return new Collection(users.map((data) => [data.id, this.client.users['~add'](data)]));
  }

  /** Sends a reply to this message. */
  async reply(options: Message.Options) {
    const body = Message['~body']<CreateMessageOptions>(options);
    const data = await this.client.api.channels.createMessage(this.channelId, {
      ...body,
      message_reference: { ...body.message_reference, message_id: this.id },
    });

    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /**
   * Updates the message.
   *
   * @returns A new message object. The original is unchanged.
   */
  async edit(options: Message.EditOptions): Promise<Message> {
    const data = await this.client.api.channels //
      .editMessage(this.channelId, this.id, Message['~body'](options));
    return this.client.messages['~make']({ ...data, guild_id: this.guildId });
  }

  /** Deletes this message. */
  async delete() {
    await this.client.api.channels.deleteMessage(this.channelId, this.id);
  }

  /**
   * Pins the message in its channel.
   *
   * @param reason Reason recorded in the audit log.
   */
  async pin(reason?: string) {
    await this.client.api.channels.pinMessage(this.channelId, this.id, { reason });
  }

  /** Unpins the message. */
  async unpin(reason?: string) {
    await this.client.api.channels.unpinMessage(this.channelId, this.id, { reason });
  }

  /** Publishes an announcement to all channels following the source channel. */
  async publish() {
    await this.client.api.channels.crosspostMessage(this.channelId, this.id);
  }

  /**
   * Starts a thread from this message.
   *
   * @param reason Reason recorded in the audit log.
   */
  async startThread(options: Message.ThreadOptions, reason?: string): Promise<ThreadChannel> {
    const data = await this.client.api.channels //
      .createThread(this.channelId, Payload.write(options), this.id, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }

  /** Adds a reaction as the bot. */
  async react(emoji: Emoji.Resolvable) {
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    await this.client.api.channels //
      .addMessageReaction(this.channelId, this.id, identifier);
  }

  /** Removes the bot's reaction or the specified user's reaction. */
  async removeReaction(emoji: Emoji.Resolvable, user?: User.Resolvable) {
    const { channels } = this.client.api;
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    if (user) {
      const userId = Base['~resolveId'](user);
      await channels.deleteUserMessageReaction(this.channelId, this.id, identifier, userId);
    } else {
      await channels.deleteOwnMessageReaction(this.channelId, this.id, identifier);
    }
  }

  /** Clears all reactions for one emoji, or all emojis when omitted. */
  async clearReactions(emoji?: Emoji.Resolvable) {
    const { channels } = this.client.api;
    if (!emoji) return channels.deleteAllMessageReactions(this.channelId, this.id);

    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    await channels.deleteAllMessageReactionsForEmoji(this.channelId, this.id, identifier);
  }
}

export namespace Message {
  /** Discord message payload with the guild ID when available. */
  export type Data = APIMessage & { guild_id?: Snowflake };

  /** Message or message ID. */
  export type Resolvable = Snowflake | PartialMessage;

  /** Message payload or a string for text-only content. */
  export type With<Body> =
    | string
    | (Payload.Body<Omit<Body, 'flags' | 'files'>> & {
        flags?: BitField.Resolvable<MessageFlags>;
        files?: RawFile[];
      });

  /** Options for sending a message. */
  export type Options = With<CreateMessageOptions>;

  /** Editable message properties. */
  export type EditOptions = With<EditMessageOptions>;

  /** Pagination for users who reacted with an emoji. */
  export type ReactionUsersOptions = RESTGetAPIChannelMessageReactionUsersQuery;

  /** Options for starting a thread from a message. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

/** A message with the full data supplied by Discord. */
export class Message extends PartialMessage<Message.Data> {
  declare readonly author: User;

  override '~patch'(data: Partial<Message.Data>) {
    const { referenced_message, guild_id = this.guildId } = data;
    if (referenced_message)
      this['~referenced'] = new Message(this.client, { ...referenced_message, guild_id });
    // An explicit null means the referenced message was deleted
    if (referenced_message === null) this['~referenced'] = undefined;

    if (data.author) this.author['~patch'](data.author);
    // Preserve the guild ID because only gateway payloads include it
    return super['~patch']({ ...data, guild_id });
  }
  // Copy the author because message patches update both objects
  override '~copy'() {
    return Object.assign(super['~copy'](), { author: this.author['~copy']() });
  }

  override toString() {
    return this.content;
  }

  override get components() {
    return super.components ?? [];
  }
  get flags() {
    return new MessageFlagsBitField(this['~data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    this['~patch'](data);
    return this;
  }

  static '~body'<Body extends object>(options: Message.With<Body>): Body;

  static '~body'(options: Message.With<object>) {
    if (typeof options === 'string') return { content: options };
    const { flags, files, ...body } = options;
    return {
      ...Payload.write<object>(body),
      flags: flags === undefined ? undefined : Number(MessageFlagsBitField.resolve(flags)),
      files,
    };
  }
}
