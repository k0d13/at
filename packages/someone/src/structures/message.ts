import type { CreateMessageOptions, EditMessageOptions } from '@discordjs/core/http-only';
import type { RawFile } from '@discordjs/rest';
import {
  type APIMessage,
  type APIMessageTopLevelComponent,
  ChannelType,
  type MessageFlags,
  MessageReferenceType,
  type RESTPostAPIChannelMessagesThreadsJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ReactionManager } from '#/managers/reaction-manager.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { MessageFlagsBitField } from '#/utils/bit-fields/message-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { Attachment } from './attachment.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { Channel } from './channels/channel.js';
import type { TextChannel } from './channels/text-channel.js';
import type { ThreadChannel } from './channels/thread-channel.js';
import { Component } from './components/component.js';
import { Embed } from './embed.js';
import type { Emoji } from './emoji.js';
import { InteractionMetadata } from './interaction-metadata.js';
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
  ' referenced': Message | undefined;

  constructor(client: Client, data: Data) {
    super(client, data);

    // Process the older message first so its author data cannot overwrite newer data on a later
    // read
    const { referenced_message, guild_id } = data;
    if (referenced_message)
      this[' referenced'] = new Message(client, { ...referenced_message, guild_id });

    // Capture the author's details as they were when the message was sent
    if (!data.author) return;

    // Webhook authors can represent arbitrary identities. Keep them out of the user cache
    this.author = data.webhook_id
      ? new User(client, data.author)
      : client.users[' cache'].add(data.author);
  }

  /** User who triggered the message if not the author, such as whoever added the bot. */
  get actor() {
    const { actor } = this[' data'];
    return actor && this.client.users[' get'](actor);
  }

  get type(): Data['type'] {
    return this[' data'].type;
  }
  get content(): Data['content'] {
    return this[' data'].content;
  }

  get embeds(): Embed[] | Extract<Data['embeds'], undefined> {
    const embeds = this[' data'].embeds?.map((data) => new Embed(this.client, data));
    return embeds as Embed[] | Extract<Data['embeds'], undefined>;
  }

  get components(): Component.Of<APIMessageTopLevelComponent>[] | undefined {
    return this[' data'].components?.map((data) => Component.create(this.client, data));
  }

  get attachments(): Attachment[] | Extract<Data['attachments'], undefined> {
    const attachments = this[' data'].attachments?.map((data) => new Attachment(this.client, data));
    return attachments as Attachment[] | Extract<Data['attachments'], undefined>;
  }

  get stickers() {
    return this[' data'].sticker_items?.map((data) => new PartialSticker(this.client, data));
  }

  get reactions(): ReactionManager {
    return this[' keep']('reactions', new ReactionManager(this));
  }

  get poll() {
    const { poll } = this[' data'];
    return poll && new Poll(this.client, poll, this);
  }

  get mentionedUsers() {
    return (this[' data'].mentions ?? []).map((user) => this.client.users[' get'](user));
  }

  get mentionedRoleIds() {
    return this[' data'].mention_roles ?? [];
  }
  get mentionsEveryone(): Data['mention_everyone'] {
    return this[' data'].mention_everyone;
  }

  /** Public channels mentioned in a message published from a followed channel. */
  get mentionedChannels() {
    return (this[' data'].mention_channels ?? []).map((data) => this.client.channels[' get'](data));
  }

  /** Data for users, members, roles and channels that the message's select menus refer to. */
  get resolved(): Payload.Read<Data['resolved']> {
    return Payload.read<Data['resolved']>(this[' data'].resolved);
  }

  /** Whether the message is a forward. Its content is on `reference`, not on the message itself. */
  get forwarded() {
    return this[' data'].message_reference?.type === MessageReferenceType.Forward;
  }

  /**
   * Message referenced by this reply or forward. Some replies include the full message. Forwards
   * include the content as it was when forwarded, without the author.
   */
  get reference(): PartialMessage | undefined {
    if (this[' referenced']) return this[' referenced'];

    const { message_reference: reference, message_snapshots: snapshots } = this[' data'];
    if (!reference?.message_id) return undefined;

    const { message_id, channel_id: id, guild_id } = reference;
    // The cached original may have been edited since, so prefer what was forwarded
    const forwarded = snapshots?.[0]?.message;
    if (forwarded) {
      const data = { ...forwarded, id: message_id, channel_id: id, guild_id };
      return new PartialMessage(this.client, data);
    }

    return this.client.channels[' getText']({ id, guild_id }).messages[' get'](message_id);
  }

  /** Interaction that the message responds to, including who triggered it. */
  get interactionMetadata() {
    const metadata = this[' data'].interaction_metadata;
    return metadata && new InteractionMetadata(this.client, metadata);
  }

  /** Participants and end time of the call that this message announces in a direct message. */
  get call() {
    const { call } = this[' data'];
    if (!call) return undefined;

    const { participants: participantIds, ended_timestamp: ended } = call;
    return { participantIds, endedAt: ended ? new Date(ended) : undefined };
  }

  /** Purchase or renewal that this message announces for a role subscription. */
  get roleSubscriptionData(): Payload.Read<Data['role_subscription_data']> {
    return Payload.read<Data['role_subscription_data']>(this[' data'].role_subscription_data);
  }

  /** Rich Presence activity that the message invites people to. */
  get activity(): Payload.Read<Data['activity']> {
    return Payload.read<Data['activity']>(this[' data'].activity);
  }

  /** Client theme shared in the message. */
  get sharedClientTheme(): Payload.Read<Data['shared_client_theme']> {
    return Payload.read<Data['shared_client_theme']>(this[' data'].shared_client_theme);
  }

  /** Partial application data included with Rich Presence embeds. */
  get application(): Payload.Read<Data['application']> {
    return Payload.read<Data['application']>(this[' data'].application);
  }

  /** Thread started from this message, if included by Discord. */
  get thread() {
    const { thread } = this[' data'];
    if (!thread) return undefined;
    return this.client.channels[' cache'].make({
      guild_id: this.guildId,
      ...thread,
    }) as ThreadChannel;
  }

  /** Application whose interaction the message responds to. */
  get applicationId(): Data['application_id'] {
    return this[' data'].application_id;
  }

  /**
   * Webhook that sent the message. For interaction replies, the webhook ID is the application ID.
   */
  get webhook() {
    const id = this[' data'].webhook_id;
    return id ? new PartialWebhook(this.client, { id }) : undefined;
  }

  get pinned(): Data['pinned'] {
    return this[' data'].pinned;
  }

  /** Whether Discord read the message aloud. */
  get tts(): Data['tts'] {
    return this[' data'].tts;
  }

  /** Value supplied when sending the message. Only available when the message first arrives. */
  get nonce(): Data['nonce'] {
    return this[' data'].nonce;
  }

  /** Approximate position in a thread. There can be gaps and duplicates. */
  get position(): Data['position'] {
    return this[' data'].position;
  }

  get channelId() {
    return this[' data'].channel_id;
  }

  /** Guild ID, if known from the message or its source. */
  get guildId(): Data['guild_id'] {
    return this[' data'].guild_id;
  }

  /** Cached channel or a partial text channel that still supports sending messages. */
  get channel(): Channel.Text | TextChannel<undefined> {
    return this.client.channels[' getText']({
      id: this.channelId,
      guild_id: this.guildId,
    });
  }

  get guild() {
    const id = this[' data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds[' get']({ id });
  }

  /** Time supplied by Discord, including the original send time on a forwarded snapshot. */
  get timestamp() {
    const { timestamp } = this[' data'];
    return timestamp ? new Date(timestamp) : undefined;
  }

  get editedAt() {
    const edited = this[' data'].edited_timestamp;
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

  /**
   * Finds the first component anywhere in the message that matches. A type check such as
   * `instanceof` narrows the result.
   */
  findComponent<Found extends Component>(
    predicate: (component: Component) => component is Found,
  ): Found | undefined;
  findComponent(predicate: (component: Component) => boolean): Component | undefined;
  findComponent(predicate: (component: Component) => boolean) {
    return Component.find(this.components ?? [], predicate);
  }

  override complete(): this is Message {
    return this instanceof Message;
  }

  /** Fetches the complete message. */
  async fetch(): Promise<Message> {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    return this.client[' messages'].add({ ...data, guild_id: this.guildId });
  }

  /** Sends a reply to this message. */
  async reply(options: Message.Options) {
    const body = Message[' body']<CreateMessageOptions>(options);
    const data = await this.client.api.channels.createMessage(this.channelId, {
      ...body,
      message_reference: { ...body.message_reference, message_id: this.id },
    });

    return this.client[' messages'].add({ ...data, guild_id: this.guildId });
  }

  /**
   * Updates the message.
   *
   * @returns A new message object. The original is unchanged.
   */
  async edit(options: Message.EditOptions): Promise<Message> {
    return this.channel.messages.edit(this, options);
  }

  /** Deletes this message. */
  async delete() {
    await this.channel.messages.delete(this);
  }

  /**
   * Pins the message in its channel.
   *
   * @param reason Reason recorded in the audit log.
   */
  async pin(reason?: string) {
    await this.channel.messages.pin(this, reason);
  }

  /** Unpins the message. */
  async unpin(reason?: string) {
    await this.channel.messages.unpin(this, reason);
  }

  /** Publishes an announcement to all channels following the source channel. */
  async publish() {
    await this.channel.messages.publish(this);
  }

  /**
   * Starts a thread from this message.
   *
   * @param reason Reason recorded in the audit log.
   */
  async startThread(options: Message.ThreadOptions, reason?: string): Promise<ThreadChannel> {
    const { name, auto_archive_duration, rate_limit_per_user } =
      Payload.write<RESTPostAPIChannelMessagesThreadsJSONBody>(options);
    const data = await this.client.api.channels.createThread(
      this.channelId,
      { name, auto_archive_duration, rate_limit_per_user },
      this.id,
      { reason },
    );
    return this.client.channels[' cache'].add(data) as ThreadChannel;
  }

  /** Adds a reaction as the bot. */
  async react(emoji: Emoji.Resolvable) {
    await this.channel.messages.react(this, emoji);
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

  /** Options for starting a thread from a message. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelMessagesThreadsJSONBody>;
}

/** A message with the full data supplied by Discord. */
export class Message extends PartialMessage<Message.Data> {
  declare readonly author: User;

  override ' patch'(data: Partial<Message.Data>) {
    const { referenced_message, guild_id = this.guildId } = data;
    if (referenced_message)
      this[' referenced'] = new Message(this.client, { ...referenced_message, guild_id });
    // An explicit null means the referenced message was deleted
    if (referenced_message === null) this[' referenced'] = undefined;

    if (data.author) this.author[' patch'](data.author);
    // Preserve the guild ID because only gateway payloads include it
    return super[' patch']({ ...data, guild_id });
  }
  // Copy the author because message patches update both objects
  override ' copy'() {
    return Object.assign(super[' copy'](), { author: this.author[' copy']() });
  }

  override toString() {
    return this.content;
  }

  override get timestamp() {
    return super.timestamp!;
  }

  override get components() {
    return super.components ?? [];
  }
  get flags() {
    return new MessageFlagsBitField(this[' data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.channels //
      .getMessage(this.channelId, this.id);
    this[' patch'](data);
    return this;
  }

  static ' body'<Body extends object>(options: Message.With<Body>): Body;

  static ' body'(options: Message.With<object>) {
    if (typeof options === 'string') return { content: options };
    const { flags, files, ...body } = options;
    return {
      ...Payload.write<object>(body),
      flags: flags === undefined ? undefined : Number(MessageFlagsBitField.resolve(flags)),
      files,
    };
  }
}
