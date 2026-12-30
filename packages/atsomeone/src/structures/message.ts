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
  /** The least that is known of a message: its id and its channel. */
  export type Data = Pick<APIMessage, 'id' | 'channel_id'> & Partial<Message.Data>;
}

/** A message that Discord may have sent only some of. */
export class PartialMessage<
  Data extends PartialMessage.Data = PartialMessage.Data,
> extends BaseSnowflake<Data> {
  /** The author as they were when it was sent. Undefined if Discord did not send one. */
  readonly author: User | undefined;

  // What this replies to, if Discord sent it
  '~referenced': Message | undefined;

  constructor(client: Client, data: Data) {
    super(client, data);

    // Before the author, as this one is older. Made once, or reading it later would cache old data
    const { referenced_message, guild_id } = data;
    if (referenced_message)
      this['~referenced'] = new Message(client, { ...referenced_message, guild_id });

    // Once, not per read: a message holds its author as they were when it was sent
    if (!data.author) return;

    // A webhook's author is not a real user, so is kept out of the cache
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

  /**
   * The message this replies to or forwards.
   *
   * Discord sends all of it for some replies.
   */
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
   * The webhook that sent it.
   *
   * Also set on replies to interactions, where its id is the application's.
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

  /** Discord leaves this out of most messages, so it is only there if where it came from knew. */
  get guildId(): Data['guild_id'] {
    return this['~data'].guild_id;
  }

  /** The cached channel, or else one that only has what is known, which can still be sent to. */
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

  /** Undefined if there is no telling whether it is in a guild. */
  get url() {
    const { guildId, type } = this.channel;
    const isDM = type === ChannelType.DM || type === ChannelType.GroupDM;
    const place = this.guildId ?? guildId ?? (isDM ? '@me' : undefined);
    return place && `https://discord.com/channels/${place}/${this.channelId}/${this.id}`;
  }

  /** Find the component with this custom id, such as a button, wherever in the message it is. */
  resolveComponent(customId: string) {
    return Component.resolve(this.components ?? [], customId);
  }

  override complete(): this is Message {
    return this instanceof Message;
  }

  /** Fetch the whole message. */
  async fetch(): Promise<Message> {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /**
   * Fetch who reacted with an emoji, by user id.
   *
   * Discord gives 25 unless `limit` says otherwise, and at most 100 at a time.
   */
  async fetchReactionUsers(emoji: Emoji.Resolvable, options: Message.ReactionUsersOptions = {}) {
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    const users = await this.client.api.channels //
      .getMessageReactions(this.channelId, this.id, identifier, options);
    return new Collection(users.map((data) => [data.id, this.client.users['~add'](data)]));
  }

  /** Reply to this message. */
  async reply(options: Message.Options) {
    const body = Message['~body']<CreateMessageOptions>(options);
    const data = await this.client.api.channels.createMessage(this.channelId, {
      ...body,
      message_reference: { ...body.message_reference, message_id: this.id },
    });

    return this.client.messages['~add']({ ...data, guild_id: this.guildId });
  }

  /**
   * Edit the message.
   *
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Message.EditOptions): Promise<Message> {
    const data = await this.client.api.channels //
      .editMessage(this.channelId, this.id, Message['~body'](options));
    return this.client.messages['~make']({ ...data, guild_id: this.guildId });
  }

  /** Delete the message. */
  async delete() {
    await this.client.api.channels.deleteMessage(this.channelId, this.id);
  }

  /**
   * Pin the message in its channel.
   *
   * @param reason Shown in the audit log
   */
  async pin(reason?: string) {
    await this.client.api.channels.pinMessage(this.channelId, this.id, { reason });
  }

  /** Unpin the message. */
  async unpin(reason?: string) {
    await this.client.api.channels.unpinMessage(this.channelId, this.id, { reason });
  }

  /** Publish a message in an announcement channel to every channel that follows it. */
  async publish() {
    await this.client.api.channels.crosspostMessage(this.channelId, this.id);
  }

  /**
   * Start a thread from this message.
   *
   * @param reason Shown in the audit log
   */
  async startThread(options: Message.ThreadOptions, reason?: string): Promise<ThreadChannel> {
    const data = await this.client.api.channels //
      .createThread(this.channelId, Payload.write(options), this.id, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }

  /** React to the message as the client. */
  async react(emoji: Emoji.Resolvable) {
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    await this.client.api.channels //
      .addMessageReaction(this.channelId, this.id, identifier);
  }

  /** Remove the client's own reaction, or a user's if given one. */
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

  /** Remove everyone's reactions, of one emoji or of them all. */
  async clearReactions(emoji?: Emoji.Resolvable) {
    const { channels } = this.client.api;
    if (!emoji) return channels.deleteAllMessageReactions(this.channelId, this.id);

    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    await channels.deleteAllMessageReactionsForEmoji(this.channelId, this.id, identifier);
  }
}

export namespace Message {
  /** Discord's message, with the guild it is in if known. */
  export type Data = APIMessage & { guild_id?: Snowflake };

  /** A message, or its id. */
  export type Resolvable = Snowflake | PartialMessage;

  /** The body of a message, or just a string for just its content. */
  export type With<Body> =
    | string
    | (Payload.Body<Omit<Body, 'flags' | 'files'>> & {
        flags?: BitField.Resolvable<MessageFlags>;
        files?: RawFile[];
      });

  /** What to send in a new message. */
  export type Options = With<CreateMessageOptions>;

  /** What to change on a message. */
  export type EditOptions = With<EditMessageOptions>;

  /** Which of the users who reacted to get. */
  export type ReactionUsersOptions = RESTGetAPIChannelMessageReactionUsersQuery;

  /** How to set up a thread started from a message. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

/** A message with everything Discord sends. */
export class Message extends PartialMessage<Message.Data> {
  declare readonly author: User;

  override '~patch'(data: Partial<Message.Data>) {
    const { referenced_message, guild_id = this.guildId } = data;
    if (referenced_message)
      this['~referenced'] = new Message(this.client, { ...referenced_message, guild_id });
    // Null once it is deleted
    if (referenced_message === null) this['~referenced'] = undefined;

    if (data.author) this.author['~patch'](data.author);
    // Only what comes from the gateway says which guild
    return super['~patch']({ ...data, guild_id });
  }
  // Patched along with the message, so has to be copied with it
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
