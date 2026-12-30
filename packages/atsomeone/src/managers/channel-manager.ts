import { ChannelType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import { BaseChannel } from '#/structures/channels/base-channel.js';
import type { Channel } from '#/structures/channels/channel.js';
import { DMChannel } from '#/structures/channels/dm-channel.js';
import { GroupDMChannel } from '#/structures/channels/group-dm-channel.js';
import { GuildAnnouncementChannel } from '#/structures/channels/guild-announcement-channel.js';
import { GuildCategoryChannel } from '#/structures/channels/guild-category-channel.js';
import { GuildForumChannel } from '#/structures/channels/guild-forum-channel.js';
import { GuildMediaChannel } from '#/structures/channels/guild-media-channel.js';
import { GuildStageChannel } from '#/structures/channels/guild-stage-channel.js';
import { GuildTextChannel } from '#/structures/channels/guild-text-channel.js';
import { GuildVoiceChannel } from '#/structures/channels/guild-voice-channel.js';
import { GuildVoicedChannel } from '#/structures/channels/guild-voiced-channel.js';
import { TextChannel } from '#/structures/channels/text-channel.js';
import { ThreadChannel } from '#/structures/channels/thread-channel.js';
import { Cache } from '#/utils/cache.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Channels accessible to the client. */
export class ChannelManager extends BaseManager {
  readonly '~cache': Cache<Channel>;

  constructor(client: Client) {
    super(client);
    this['~cache'] = new Cache({
      limit: this.client['~limits'].channels,
      idOf: (data) => data.id,
      create: (data) => this.#create(data),
      groupOf: (channel) => channel.guildId,
      // A channel type change can require a different class
      canPatch: (channel, data) => channel.type === data.type,
    });
  }

  /**
   * Cached channels. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this['~cache'].entries;
  }

  // Prefer the cached channel. Otherwise use the most specific class the payload allows
  '~get'<Type extends keyof Channel.Types>(
    data: Channel.PartialData & { type: Type },
  ): Channel.Types[Type];
  '~get'(data: Channel.Data): Channel;
  '~get'<Kind extends Channel = Channel>(data: Channel.PartialData): Kind | BaseChannel<undefined>;

  '~get'(data: Channel.PartialData) {
    return this.cache.get(data.id) ?? this.#create(data, false);
  }

  // Preserve message support even when the exact channel type is unknown
  '~getText'<Kind extends Channel.Text = Channel.Text>(
    data: Channel.PartialData,
  ): Kind | TextChannel<undefined> {
    const cached = this.cache.get(data.id);
    return cached instanceof TextChannel
      ? (cached as Kind)
      : new TextChannel<undefined>(this.client, data, false);
  }

  // Preserve voice support even when the exact channel type is unknown
  '~getVoice'(data: Channel.PartialData): Channel.Voice | GuildVoicedChannel<undefined> {
    const cached = this.cache.get(data.id) as Channel.Voice | undefined;
    return cached ?? new GuildVoicedChannel<undefined>(this.client, data, false);
  }

  /** Returns a cached channel or fetches it from Discord. */
  async fetch(resolvable: Channel.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](resolvable);
    const cached = force ? undefined : this.cache.get(id);
    return cached ?? this['~cache'].add(await this.client.api.channels.get(id));
  }

  /**
   * Updates a channel.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new channel object. Existing objects are unchanged.
   */
  async edit(channel: Channel.Resolvable, options: Channel.EditOptions, reason?: string) {
    const data = await this.client.api.channels //
      .edit(Base['~resolveId'](channel), Payload.write(options), { reason });
    return this['~cache'].make(data);
  }

  /** Deletes a channel. */
  async delete(channel: Channel.Resolvable, reason?: string) {
    await this.client.api.channels.delete(Base['~resolveId'](channel), { reason });
  }

  #create(data: Channel.PartialData, isComplete = true): Channel {
    const { client } = this;

    switch (data.type) {
      case ChannelType.GuildText:
        return new GuildTextChannel<ChannelType.GuildText>(client, data, isComplete);
      case ChannelType.DM:
        return new DMChannel(client, data, isComplete);
      case ChannelType.GuildVoice:
        return new GuildVoiceChannel(client, data, isComplete);
      case ChannelType.GroupDM:
        return new GroupDMChannel(client, data, isComplete);
      case ChannelType.GuildCategory:
        return new GuildCategoryChannel(client, data, isComplete);
      case ChannelType.GuildAnnouncement:
        return new GuildAnnouncementChannel(client, data, isComplete);
      case ChannelType.AnnouncementThread:
      case ChannelType.PublicThread:
      case ChannelType.PrivateThread:
        return new ThreadChannel(client, data, isComplete);
      case ChannelType.GuildStageVoice:
        return new GuildStageChannel(client, data, isComplete);
      case ChannelType.GuildForum:
        return new GuildForumChannel<ChannelType.GuildForum>(client, data, isComplete);
      case ChannelType.GuildMedia:
        return new GuildMediaChannel(client, data, isComplete);
      // Fall back to the base class when the channel type is missing or unknown
      default:
        return new BaseChannel(client, data, isComplete) as unknown as Channel;
    }
  }
}
