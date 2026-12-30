import { Collection } from '@discordjs/collection';
import type { APIGuildMember, Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { GuildMember, PartialGuildMember } from '#/structures/guild-member.js';
import type { Guild } from '#/structures/guild.js';
import { BaseManager } from './base-manager.js';

export namespace GuildMemberManager {
  /** How many members to get. */
  export interface FetchOptions {
    /** At most this many */
    limit?: number;
  }
}

/** The members of a guild. */
export class GuildMemberManager extends BaseManager<GuildMember, PartialGuildMember> {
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
   * Get a member from the cache, or fetch them.
   *
   * Without the `GuildMembers` intent, one from the cache can be out of date, so use `force`.
   */
  fetch(
    resolvable: GuildMember.Resolvable,
    options?: BaseManager.FetchOptions,
  ): Promise<GuildMember>;
  /** Fetch many members. Without a `limit`, that is every one, in pages of 1000. */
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

  /** Get the client's own member from the cache, or fetch it. */
  async fetchMe(options?: BaseManager.FetchOptions) {
    return this.fetch(this.client.user.id, options);
  }

  /**
   * Find members by the start of a username or nickname.
   *
   * Gets one unless given a `limit`, which can be up to 1000.
   */
  async search(query: string, { limit }: GuildMemberManager.FetchOptions = {}) {
    const members = await this.client.api.guilds //
      .searchForMembers(this.#guild.id, { query, limit });
    return new Collection(members.map((data) => [data.user.id, this['~add'](data)]));
  }

  async #fetchMany({ limit = Infinity }: GuildMemberManager.FetchOptions) {
    const members = new Collection<Snowflake, GuildMember>();

    while (members.size < limit) {
      // Discord gives no more than this at once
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
