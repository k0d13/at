import { Collection } from '@discordjs/collection';
import type { APIGuildMember, Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { GuildMember, PartialGuildMember } from '#/structures/guild-member.js';
import type { Guild } from '#/structures/guild.js';
import { BaseManager } from './base-manager.js';

export namespace GuildMemberManager {
  /** Member fetch limits. */
  export interface FetchOptions {
    /** Maximum number of members to return. */
    limit?: number;
  }
}

/** Manages the guild's members. */
export class GuildMemberManager extends BaseManager<GuildMember> {
  readonly #guild: Guild;

  constructor(guild: Guild) {
    super(guild.client, guild.client['~limits'].members);
    this.#guild = guild;
  }

  '~idOf'(data: APIGuildMember) {
    return data.user.id;
  }
  '~create'(data: APIGuildMember) {
    return new GuildMember(this.client, data, this.#guild);
  }

  /**
   * Returns a cached member or fetches one from Discord. Without the `GuildMembers` intent, use
   * `force` to avoid stale roles or permissions.
   */
  fetch(
    resolvable: GuildMember.Resolvable,
    options?: BaseManager.FetchOptions,
  ): Promise<GuildMember>;
  /** Fetches guild members in batches of 1,000. Omit `limit` to fetch all members. */
  fetch(options?: GuildMemberManager.FetchOptions): Promise<Collection<Snowflake, GuildMember>>;
  async fetch(
    target: GuildMember.Resolvable | GuildMemberManager.FetchOptions = {},
    { force }: BaseManager.FetchOptions = {},
  ) {
    if (typeof target === 'string' || target instanceof PartialGuildMember) {
      const id = Base['~resolveId'](target);
      const cached = force ? undefined : this.cache.get(id);
      return cached ?? this['~add'](await this.client.api.guilds.getMember(this.#guild.id, id));
    }

    return this.#fetchMany(target);
  }

  /** Returns the bot's cached guild membership or fetches it from Discord. */
  async fetchMe(options?: BaseManager.FetchOptions) {
    return this.fetch(this.client.user.id, options);
  }

  /**
   * Finds members by username or nickname prefix. Defaults to one match and accepts a `limit` of up
   * to 1,000.
   */
  async search(query: string, { limit }: GuildMemberManager.FetchOptions = {}) {
    const members = await this.client.api.guilds //
      .searchForMembers(this.#guild.id, { query, limit });
    return new Collection(members.map((data) => [data.user.id, this['~add'](data)]));
  }

  async #fetchMany({ limit = Infinity }: GuildMemberManager.FetchOptions) {
    const members = new Collection<Snowflake, GuildMember>();

    while (members.size < limit) {
      // Discord returns at most 1,000 members per request
      const size = Math.min(limit - members.size, 1000);
      const page = await this.client.api.guilds.getMembers(this.#guild.id, {
        limit: size,
        after: members.lastKey(),
      });

      for (const data of page) members.set(data.user.id, this['~add'](data));
      if (page.length < size) break;
    }

    return members;
  }
}
