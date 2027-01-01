import { Collection } from '@discordjs/collection';
import type {
  APIGuildMember,
  APIRole,
  RESTGetAPICurrentUserGuildsQuery,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import { Guild, PartialGuild } from '#/structures/guild.js';
import type { Presence } from '#/structures/presence.js';
import type { VoiceState } from '#/structures/voice-state.js';
import { Cache } from '#/utils/cache.js';
import { BaseManager } from './base-manager.js';

export namespace GuildManager {
  /** Pagination options for the bot's guilds. */
  export interface FetchOptions extends Omit<RESTGetAPICurrentUserGuildsQuery, 'with_counts'> {
    /** Include approximate member and presence counts. */
    withCounts?: boolean;
  }

  export type FetchGuildOptions = BaseManager.FetchOptions & Guild.FetchOptions;

  /** Raw Discord data cached for one guild. */
  export interface Saved {
    /** Guild data, or `undefined` when only the guild's channels are cached. */
    guild: Guild.Data | undefined;
    roles: APIRole[];
    members: APIGuildMember[];
    voiceStates: VoiceState.Data[];
    presences: Presence.Data[];
    channels: Channel.Data[];
  }
}

/** Guilds accessible to the client. */
export class GuildManager extends BaseManager {
  readonly '~cache': Cache<Guild>;

  constructor(client: Client) {
    super(client);
    this['~cache'] = new Cache({
      limit: this.client['~limits'].guilds,
      idOf: (data) => data.id,
      create: (data) => new Guild(client, data),
      // Channels and messages have caches of their own, even when the guild is not cached
      onRemove: (id) => {
        client.channels['~cache'].removeIn(id);
        for (const message of client['~messages'].entries.values())
          if (message.guildId === id) client['~messages'].remove(message.id);
      },
    });
  }

  /**
   * Cached guilds. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this['~cache'].entries;
  }

  // Include guilds represented only by cached channels
  '~knownIds'() {
    return new Set([...this.cache.keys(), ...this.client.channels['~cache'].groupIds()]);
  }

  // Copy the snapshot so later cache updates cannot affect an in-progress save
  '~save'(id: Snowflake): GuildManager.Saved {
    const { channels } = this.client;
    const guild = this.cache.get(id);

    return {
      guild: guild && { ...guild['~data'] },
      roles: guild?.roles.cache.map((role) => ({ ...role['~data'] })) ?? [],
      members: guild?.members.cache.map((member) => ({ ...member['~data'] })) ?? [],
      voiceStates: guild?.voiceStates.cache.map((state) => ({ ...state['~data'] })) ?? [],
      presences: guild?.presences.cache.map((presence) => ({ ...presence['~data'] })) ?? [],
      channels: channels['~cache']
        .in(id)
        .map((channel) => ({ ...channel['~data'] }) as Channel.Data),
    };
  }

  '~load'({ guild: data, roles, members, voiceStates, presences, channels }: GuildManager.Saved) {
    const guild = data && this['~cache'].add(data);
    guild?.roles['~cache'].replace(roles);
    guild?.members['~cache'].replace(members);
    guild?.voiceStates['~cache'].replace(voiceStates);
    guild?.presences['~cache'].replace(presences);
    for (const channel of channels) this.client.channels['~cache'].add(channel);
  }

  // Prefer the cached guild and fall back to a partial guild
  '~get'(data: PartialGuild.Data): Guild | PartialGuild {
    return this.cache.get(data.id) ?? new PartialGuild(this.client, data);
  }

  /** Returns a cached guild or fetches it from Discord. */
  fetch(resolvable: Guild.Resolvable, options?: GuildManager.FetchGuildOptions): Promise<Guild>;
  /** Fetches up to 200 guilds the bot belongs to, keyed by ID. */
  fetch(options?: GuildManager.FetchOptions): Promise<Collection<Snowflake, Guild | PartialGuild>>;
  async fetch(
    target: Guild.Resolvable | GuildManager.FetchOptions = {},
    { force, withCounts }: GuildManager.FetchGuildOptions = {},
  ) {
    const { guilds, users } = this.client.api;
    if (typeof target === 'string' || target instanceof PartialGuild) {
      const id = Base['~resolveId'](target);
      const cached = force || withCounts ? undefined : this.cache.get(id);
      return cached ?? this['~cache'].add(await guilds.get(id, { with_counts: withCounts }));
    }

    const { withCounts: counts, ...query } = target;
    const page = await users.getGuilds({ ...query, with_counts: counts });
    return new Collection<Snowflake, Guild | PartialGuild>(
      page.map((data) => {
        const guild = this.cache.get(data.id);
        if (!guild) return [data.id, new PartialGuild(this.client, data)];
        // The list is partial. Only update fields specific to the current user and requested counts
        const { owner, permissions, approximate_member_count, approximate_presence_count } = data;
        guild['~patch']({ owner, permissions });
        if (counts) guild['~patch']({ approximate_member_count, approximate_presence_count });
        return [data.id, guild];
      }),
    );
  }

  /**
   * Fetches a public guild preview with member counts. Available for guilds the bot belongs to and
   * guilds listed in Discovery.
   */
  async fetchPreview(resolvable: Guild.Resolvable) {
    const data = await this.client.api.guilds.getPreview(Base['~resolveId'](resolvable));
    return new PartialGuild(this.client, data);
  }
}
