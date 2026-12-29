import { Collection } from '@discordjs/collection';
import type { CreateMessageOptions, EditMessageOptions } from '@discordjs/core/http-only';
import type { RawFile } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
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
  export type Data = Pick<APIMessage, 'id' | 'channel_id'> & Partial<Message.Data>;
}

export class PartialMessage<D extends PartialMessage.Data = PartialMessage.Data> extends Base<D> {
  readonly author: User | undefined;

  constructor(client: Client, data: D) {
    super(client, data);
    // Once, not per read: a message holds its author as they were when it was sent
    if (!data.author) return;

    // A webhook's author is not a real user, so is kept out of the cache
    this.author = data.webhook_id
      ? new User(client, data.author)
      : client.users['~add'](data.author);
  }

  get id() {
    return this['~data'].id;
  }

  get type(): D['type'] {
    return this['~data'].type;
  }
  get content(): D['content'] {
    return this['~data'].content;
  }

  get embeds(): Embed[] | Extract<D['embeds'], undefined> {
    const embeds = this['~data'].embeds?.map((data) => new Embed(this.client, data));
    return embeds as Embed[] | Extract<D['embeds'], undefined>;
  }

  get components(): Component.Of<APIMessageTopLevelComponent>[] | undefined {
    return this['~data'].components?.map((data) => Component.create(this.client, data));
  }
  get attachments(): Payload.Read<D['attachments']> {
    return Payload.read<D['attachments']>(this['~data'].attachments);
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
    const users = this['~data'].mentions?.map((data) => {
      return this.client.users.cache.get(data.id) ?? new User(this.client, data);
    });

    return users ?? [];
  }

  get mentionedRoleIds() {
    return this['~data'].mention_roles ?? [];
  }
  get mentionsEveryone(): D['mention_everyone'] {
    return this['~data'].mention_everyone;
  }

  // The message this replies to or forwards. Discord sends all of it for some replies
  get reference(): PartialMessage | undefined {
    const { referenced_message, message_reference, guild_id } = this['~data'];
    if (referenced_message) return new Message(this.client, { ...referenced_message, guild_id });
    if (!message_reference?.message_id) return undefined;

    return new PartialMessage(this.client, {
      id: message_reference.message_id,
      channel_id: message_reference.channel_id,
      guild_id: message_reference.guild_id,
    });
  }

  // Also set on replies to interactions, where it is the application's id
  get webhook() {
    const id = this['~data'].webhook_id;
    return id ? new PartialWebhook(this.client, { id }) : undefined;
  }

  get pinned(): D['pinned'] {
    return this['~data'].pinned;
  }
  get channelId() {
    return this['~data'].channel_id;
  }

  // Discord leaves this out of most messages, so it is only there if where it came from knew
  get guildId(): D['guild_id'] {
    return this['~data'].guild_id;
  }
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

  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  get editedAt() {
    const edited = this['~data'].edited_timestamp;
    return edited ? new Date(edited) : undefined;
  }

  // Undefined if there is no telling whether it is in a guild
  get url() {
    const { guildId, type } = this.channel;
    const isDM = type === ChannelType.DM || type === ChannelType.GroupDM;
    const place = this.guildId ?? guildId ?? (isDM ? '@me' : undefined);
    return place && `https://discord.com/channels/${place}/${this.channelId}/${this.id}`;
  }

  // The one with this custom id, such as a button, wherever in the message it is
  resolveComponent(customId: string) {
    return Component.resolve(this.components ?? [], customId);
  }

  complete(): this is Message {
    return this instanceof Message;
  }

  async fetch(): Promise<Message> {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  // Who reacted with an emoji, up to 100 at a time, by user id
  async fetchReactions(
    emoji: Emoji.Resolvable,
    query: RESTGetAPIChannelMessageReactionUsersQuery = {},
  ) {
    const identifier = typeof emoji === 'string' ? emoji : emoji.identifier;
    const users = await this.client.api.channels //
      .getMessageReactions(this.channelId, this.id, identifier, query);
    return new Collection(users.map((data) => [data.id, this.client.users['~add'](data)]));
  }

  async reply(options: Message.Options) {
    const body = Message['~body']<CreateMessageOptions>(options);
    const data = await this.client.api.channels.createMessage(this.channelId, {
      ...body,
      message_reference: { ...body.message_reference, message_id: this.id },
    });

    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async edit(options: Message.EditOptions): Promise<Message> {
    const data = await this.client.api.channels //
      .editMessage(this.channelId, this.id, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async delete() {
    await this.client.api.channels.deleteMessage(this.channelId, this.id);
  }
  async pin() {
    await this.client.api.channels.pinMessage(this.channelId, this.id);
  }
  async unpin() {
    await this.client.api.channels.unpinMessage(this.channelId, this.id);
  }

  // From an announcement channel, to every channel that follows it
  async publish() {
    await this.client.api.channels.crosspostMessage(this.channelId, this.id);
  }

  async startThread(options: Message.ThreadOptions, reason?: string): Promise<ThreadChannel> {
    const data = await this.client.api.channels //
      .createThread(this.channelId, Payload.write(options), this.id, { reason });
    return this.client.channels['~add'](data) as ThreadChannel;
  }

  async react(emoji: Emoji.Resolvable) {
    const identifier = typeof emoji === 'string' ? emoji : emoji.identifier;
    await this.client.api.channels //
      .addMessageReaction(this.channelId, this.id, identifier);
  }

  // The client's own, unless given a user
  async removeReaction(emoji: Emoji.Resolvable, user?: User.Resolvable) {
    const { channels } = this.client.api;
    const identifier = typeof emoji === 'string' ? emoji : emoji.identifier;
    if (user) {
      const userId = this.client.users.resolveId(user);
      await channels.deleteUserMessageReaction(this.channelId, this.id, identifier, userId);
    } else {
      await channels.deleteOwnMessageReaction(this.channelId, this.id, identifier);
    }
  }

  // Everyone's, of one emoji or of them all
  async clearReactions(emoji?: Emoji.Resolvable) {
    const { channels } = this.client.api;
    if (!emoji) return channels.deleteAllMessageReactions(this.channelId, this.id);

    const identifier = typeof emoji === 'string' ? emoji : emoji.identifier;
    await channels.deleteAllMessageReactionsForEmoji(this.channelId, this.id, identifier);
  }
}

export namespace Message {
  export type Data = APIMessage & { guild_id?: Snowflake };
  export type Resolvable = Snowflake | PartialMessage;

  // Just a string for just content
  export type With<T> =
    | string
    | (Payload.Body<Omit<T, 'flags' | 'files'>> & {
        flags?: BitField.Resolvable<MessageFlags>;
        files?: RawFile[];
      });
  export type Options = With<CreateMessageOptions>;
  export type EditOptions = With<EditMessageOptions>;
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
}

export class Message extends PartialMessage<Message.Data> {
  declare readonly author: User;

  override '~patch'(data: Partial<Message.Data>) {
    if (data.author) this.author['~patch'](data.author);
    return super['~patch'](data);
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

  override async edit(options: Message.EditOptions) {
    const data = await this.client.api.channels //
      .editMessage(this.channelId, this.id, Message['~body'](options));
    this['~patch'](data);
    return this;
  }

  static '~body'<T extends object>(options: Message.With<T>): T;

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
