import { Collection } from '@discordjs/collection';
import type { StartForumThreadOptions } from '@discordjs/core/http-only';
import { channelMention } from '@discordjs/formatters';
import { makeURLSearchParams } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
import {
  type APIGuildForumTag,
  type APIOverwrite,
  type APIThreadMetadata,
  type ChannelType,
  OverwriteType,
  type RESTGetAPIChannelMessagesPinsResult,
  type RESTGetAPIChannelMessagesQuery,
  type RESTPatchAPIChannelJSONBody,
  type RESTPostAPIChannelInviteJSONBody,
  type RESTPostAPIChannelThreadsJSONBody,
  type RESTPostAPIChannelWebhookJSONBody,
  type RESTPostAPIStageInstanceJSONBody,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Payload } from '#/utils/payload.js';
import type { PartialGuildMember } from './guild-member.js';
import { Invite } from './invite.js';
import { Message } from './message.js';
import { Resource } from './resource.js';
import { PartialRole } from './role.js';
import type { SoundboardSound } from './soundboard-sound.js';
import { StageInstance } from './stage-instance.js';
import { ThreadMember } from './thread-member.js';
import type { PartialUser, User } from './user.js';
import { PartialWebhook, Webhook } from './webhook.js';

export namespace PartialChannel {
  export type Data = Pick<Channel.Data, 'id'> & Partial<Channel.Data>;
}

export class PartialChannel<
  D extends PartialChannel.Data = PartialChannel.Data,
> extends Resource<D> {
  get id() {
    return this['~data'].id;
  }
  override toString() {
    return channelMention(this.id);
  }

  get type(): D['type'] {
    return this['~data'].type;
  }
  get name(): D['name'] {
    return this['~data'].name;
  }
  get topic(): D['topic'] {
    return this['~data'].topic;
  }
  get position(): D['position'] {
    return this['~data'].position;
  }
  get nsfw(): D['nsfw'] {
    return this['~data'].nsfw;
  }
  get slowmode(): D['rate_limit_per_user'] {
    return this['~data'].rate_limit_per_user;
  }

  // What roles and members can do here, where it differs from the rest of the guild
  get permissionOverwrites() {
    return this['~data'].permission_overwrites?.map(({ id, type, allow, deny }) => ({
      id,
      type,
      allow: new PermissionsBitField(BigInt(allow)),
      deny: new PermissionsBitField(BigInt(deny)),
    }));
  }

  get threadMetadata(): Payload.Read<D['thread_metadata']> {
    return Payload.read<D['thread_metadata']>(this['~data'].thread_metadata);
  }

  // Those a forum has, and those one of its posts has by id
  get availableTags(): Payload.Read<D['available_tags']> {
    return Payload.read<D['available_tags']>(this['~data'].available_tags);
  }
  get appliedTagIds(): D['applied_tags'] {
    return this['~data'].applied_tags;
  }

  get lastPinAt() {
    const pinned = this['~data'].last_pin_timestamp;
    return pinned ? new Date(pinned) : undefined;
  }

  // Both only from the gateway, for voice channels
  get status(): D['status'] {
    return this['~data'].status;
  }

  get voiceStartedAt() {
    const started = this['~data'].voice_start_time;
    return started ? new Date(started * 1000) : undefined;
  }

  get ownerId(): D['owner_id'] {
    return this['~data'].owner_id;
  }
  get lastMessageId(): D['last_message_id'] {
    return this['~data'].last_message_id;
  }
  get parentId(): D['parent_id'] {
    return this['~data'].parent_id;
  }
  get guildId(): D['guild_id'] {
    return this['~data'].guild_id;
  }

  get parent(): PartialChannel | undefined {
    const { parent_id: id, guild_id } = this['~data'];
    if (!id) return undefined;
    return this.client.channels['~get']({ id, guild_id });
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

  complete(): this is Channel {
    return this instanceof Channel;
  }

  async fetch(): Promise<Channel> {
    return this.client.channels.fetch(this.id);
  }

  async fetchMessage(id: Snowflake) {
    const data = await this.client.api.channels.getMessage(this.id, id);
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async fetchMessages(query: RESTGetAPIChannelMessagesQuery = {}) {
    const messages = await this.client.api.channels.getMessages(this.id, query);

    return new Collection(
      messages.map((data) => {
        return [data.id, new Message(this.client, { ...data, guild_id: this.guildId })];
      }),
    );
  }

  // Only while a stage channel is live
  async fetchStage(): Promise<StageInstance> {
    return new StageInstance(this.client, await this.client.api.stageInstances.get(this.id));
  }

  // Up to 50 at a time, from the last pinned
  async fetchPins({ before, limit }: Channel.PinsOptions = {}) {
    const query = makeURLSearchParams({ before: before?.toISOString(), limit });
    const { items } = (await this.client.rest.get(Routes.channelMessagesPins(this.id), {
      query,
    })) as RESTGetAPIChannelMessagesPinsResult;

    return items.map(({ message, pinned_at }) => ({
      message: new Message(this.client, { ...message, guild_id: this.guildId }),
      pinnedAt: new Date(pinned_at),
    }));
  }

  async fetchInvites() {
    const invites = await this.client.api.channels.getInvites(this.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  async fetchWebhooks() {
    const webhooks = await this.client.api.channels.getWebhooks(this.id);
    return new Collection(webhooks.map((data) => [data.id, new Webhook(this.client, data)]));
  }

  // Up to 100 at a time, from the last archived
  async fetchArchivedThreads({ isPrivate, before, limit }: Channel.ArchivedThreadsOptions = {}) {
    const { threads } = await this.client.api.channels //
      .getArchivedThreads(this.id, isPrivate ? 'private' : 'public', {
        before: before?.toISOString(),
        limit,
      });

    return new Collection(
      threads.map((data) => [data.id, this.client.channels['~add'](data as Channel.Data)]),
    );
  }

  // Who is in it, if this is a thread
  async fetchMembers(): Promise<Collection<Snowflake, ThreadMember>> {
    const members = (await this.client.api.threads.getAllMembers(this.id)) as ThreadMember.Data[];
    return new Collection(
      members.map((data) => [data.user_id, new ThreadMember(this.client, data, this)]),
    );
  }

  async send(options: Message.Options) {
    const data = await this.client.api.channels //
      .createMessage(this.id, Message['~body'](options));
    return new Message(this.client, { ...data, guild_id: this.guildId });
  }

  async sendTyping() {
    await this.client.api.channels.showTyping(this.id);
  }

  async startThread(options: Channel.ThreadOptions, reason?: string) {
    const data = await this.client.api.channels //
      .createThread(this.id, Payload.write(options), undefined, { reason });
    return this.client.channels['~add'](data);
  }

  // In a forum or media channel, which only have threads
  async createPost({ message, ...options }: Channel.PostOptions, reason?: string) {
    const data = await this.client.api.channels.createForumThread(
      this.id,
      {
        ...Payload.write<Omit<StartForumThreadOptions, 'message'>>(options),
        message: Message['~body']<StartForumThreadOptions['message']>(message),
      },
      { reason },
    );
    return this.client.channels['~add'](data);
  }

  // The rest here are for threads
  async join() {
    await this.client.api.threads.join(this.id);
  }
  async leave() {
    await this.client.api.threads.leave(this.id);
  }

  async addMember(user: User.Resolvable) {
    await this.client.api.threads.addMember(this.id, this.client.users.resolveId(user));
  }
  async removeMember(user: User.Resolvable) {
    await this.client.api.threads.removeMember(this.id, this.client.users.resolveId(user));
  }

  // The client has to be in this voice channel. One from another guild has to say which
  async playSound(sound: SoundboardSound.Resolvable) {
    const isId = typeof sound === 'string';
    await this.client.api.channels.sendSoundboardSound(this.id, {
      sound_id: isId ? sound : sound.id,
      source_guild_id: isId ? undefined : sound.guild?.id,
    });
  }

  async startStage(options: StageInstance.Options, reason?: string): Promise<StageInstance> {
    const body = Payload.write<Omit<RESTPostAPIStageInstanceJSONBody, 'channel_id'>>(options);
    const data = await this.client.api.stageInstances //
      .create({ ...body, channel_id: this.id }, { reason });
    return new StageInstance(this.client, data);
  }

  async createInvite(options: Invite.Options = {}, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelInviteJSONBody>(options);
    const data = await this.client.api.channels.createInvite(this.id, body, { reason });
    return new Invite(this.client, data);
  }

  async createWebhook(options: Webhook.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelWebhookJSONBody>(options);
    const data = await this.client.api.channels.createWebhook(this.id, body, { reason });
    return new Webhook(this.client, data);
  }

  // Sends what this announcement channel publishes to another channel too, through a webhook
  async follow(into: Channel.Resolvable, reason?: string): Promise<PartialWebhook> {
    const target = this.client.channels.resolveId(into);
    const { webhook_id: id } = await this.client.api.channels //
      .followAnnouncements(this.id, target, { reason });
    return new PartialWebhook(this.client, { id });
  }

  // Replaces what was set for them. Anything in neither list is as it is for the rest of the guild
  async setPermissions(
    target: Channel.PermissionTarget,
    { allow = [], deny = [] }: Channel.PermissionOptions,
    reason?: string,
  ) {
    const type = target instanceof PartialRole ? OverwriteType.Role : OverwriteType.Member;
    const body = {
      type,
      allow: PermissionsBitField.resolve(allow).toString(),
      deny: PermissionsBitField.resolve(deny).toString(),
    };

    await this.client.api.channels.editPermissionOverwrite(this.id, target.id, body, { reason });
  }

  async clearPermissions(target: Snowflake | Channel.PermissionTarget, reason?: string) {
    const id = typeof target === 'string' ? target : target.id;
    await this.client.api.channels.deletePermissionOverwrite(this.id, id, { reason });
  }

  async deleteMessages(messages: readonly Message.Resolvable[], reason?: string) {
    const ids = messages.map((message) => (typeof message === 'string' ? message : message.id));
    await this.client.api.channels.bulkDeleteMessages(this.id, ids, { reason });
  }

  async edit(options: Channel.EditOptions, reason?: string): Promise<Channel> {
    const data = await this.client.api.channels //
      .edit(this.id, Payload.write(options), { reason });
    return this.client.channels['~add'](data);
  }

  async delete(reason?: string) {
    await this.client.api.channels.delete(this.id, { reason });
    this.client.channels['~remove'](this.id);
  }
}

export namespace Channel {
  // Every kind of channel in one, as Discord does: which fields are there depends on the type
  export interface Data {
    id: Snowflake;
    type: ChannelType;
    name?: string | null;
    topic?: string | null;
    position?: number;
    nsfw?: boolean;
    rate_limit_per_user?: number;
    permission_overwrites?: APIOverwrite[];
    thread_metadata?: APIThreadMetadata;
    owner_id?: Snowflake;
    last_message_id?: Snowflake | null;
    parent_id?: Snowflake | null;
    guild_id?: Snowflake;
    last_pin_timestamp?: string | null;
    status?: string | null;
    voice_start_time?: number | null;
    available_tags?: APIGuildForumTag[];
    applied_tags?: Snowflake[];
  }
  export type Resolvable = Snowflake | PartialChannel;
  export type EditOptions = Payload.Write<RESTPatchAPIChannelJSONBody>;
  export type PermissionTarget = PartialRole | PartialGuildMember | PartialUser;

  export interface PermissionOptions {
    allow?: BitField.Resolvable<bigint>;
    deny?: BitField.Resolvable<bigint>;
  }

  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;
  export type PostOptions = Payload.Body<Omit<StartForumThreadOptions, 'message'>> & {
    message: Message.With<StartForumThreadOptions['message']>;
  };

  export interface PinsOptions {
    before?: Date;
    limit?: number;
  }

  export interface ArchivedThreadsOptions {
    isPrivate?: boolean;
    before?: Date;
    limit?: number;
  }
}

export class Channel extends PartialChannel<Channel.Data> {
  override async fetch() {
    const data = await this.client.api.channels.get(this.id);
    this['~patch'](data);
    return this;
  }

  override async edit(options: Channel.EditOptions, reason?: string) {
    const data = await this.client.api.channels //
      .edit(this.id, Payload.write(options), { reason });
    this['~patch'](data);
    return this;
  }
}
