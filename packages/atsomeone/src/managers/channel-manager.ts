import { ChannelType, type Snowflake } from 'discord-api-types/v10';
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
import { BaseManager } from './base-manager.js';

/** Channels accessible to the client. */
export class ChannelManager extends BaseManager<Channel> {
  // Index channels by guild to avoid scanning the entire cache for one guild
  readonly #byGuild = new Map<Snowflake, Set<Snowflake>>();

  constructor(client: Client) {
    super(client, client['~limits'].channels);
  }

  '~idOf'(data: Channel.Data) {
    return data.id;
  }
  '~create'(data: Channel.PartialData, isComplete = true): Channel {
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

  // A channel type change can require a different class
  override '~add'(data: Channel.Data) {
    const cached = this.cache.get(data.id);
    if (cached && cached.type !== data.type) this['~remove'](data.id);

    const channel = super['~add'](data);
    const { guildId } = channel;
    if (!guildId || !this.cache.has(channel.id)) return channel;

    const ids = this.#byGuild.get(guildId) ?? new Set();
    this.#byGuild.set(guildId, ids.add(channel.id));
    return channel;
  }

  override '~make'(data: Channel.Data) {
    const isSame = this.cache.get(data.id)?.type === data.type;
    return isSame ? super['~make'](data) : this['~create'](data);
  }

  override '~remove'(id: Snowflake) {
    const channel = super['~remove'](id);
    if (!channel?.guildId) return channel;

    const ids = this.#byGuild.get(channel.guildId);
    ids?.delete(id);
    if (!ids?.size) this.#byGuild.delete(channel.guildId);
    return channel;
  }

  // Channels may remain cached even when their guild is absent
  '~guildIds'() {
    return this.#byGuild.keys();
  }

  // Entries can be removed while iterating over this guild's channel IDs
  '~idsIn'(guildId: Snowflake): ReadonlySet<Snowflake> {
    return this.#byGuild.get(guildId) ?? new Set();
  }

  // Prefer the cached channel. Otherwise use the most specific class the payload allows
  '~get'<Type extends keyof Channel.Types>(
    data: Channel.PartialData & { type: Type },
  ): Channel.Types[Type];
  '~get'(data: Channel.Data): Channel;
  '~get'<Kind extends Channel = Channel>(data: Channel.PartialData): Kind | BaseChannel<undefined>;

  '~get'(data: Channel.PartialData) {
    return this.cache.get(data.id) ?? this['~create'](data, false);
  }

  // Preserve message support even when the exact channel type is unknown
  '~getText'<Kind extends Channel.Text = Channel.Text>(
    data: Channel.PartialData,
  ): Kind | TextChannel<undefined> {
    const cached = this.cache.get(data.id) as Kind | undefined;
    return cached ?? new TextChannel<undefined>(this.client, data, false);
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
    return cached ?? this['~add'](await this.client.api.channels.get(id));
  }
}
