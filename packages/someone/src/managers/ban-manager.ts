import { Collection } from '@discordjs/collection';
import type {
  RESTGetAPIGuildBansQuery,
  RESTPutAPIGuildBanJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Ban } from '#/structures/ban.js';
import { Base } from '#/structures/base.js';
import type { PartialGuild } from '#/structures/guild.js';
import { PartialUser, type User } from '#/structures/user.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

export namespace BanManager {
  /** Pagination for guild bans. */
  export type FetchOptions = RESTGetAPIGuildBansQuery;
}

/** Manages the guild's bans. Bans are never cached. */
export class BanManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Fetches the ban record for a user. */
  fetch(user: User.Resolvable): Promise<Ban>;
  /** Fetches up to 1,000 bans per request, keyed by user ID. */
  fetch(options?: BanManager.FetchOptions): Promise<Collection<Snowflake, Ban>>;
  async fetch(target: User.Resolvable | BanManager.FetchOptions = {}) {
    const { guilds } = this.client.api;
    if (typeof target === 'string' || target instanceof PartialUser) {
      const data = await guilds.getMemberBan(this.#guild.id, Base[' resolveId'](target));
      return new Ban(this.client, data, this.#guild);
    }

    const bans = await guilds.getMemberBans(this.#guild.id, target);
    return new Collection(
      bans.map((data) => [data.user.id, new Ban(this.client, data, this.#guild)]),
    );
  }

  /**
   * Bans a user, including someone who has already left the guild.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(user: User.Resolvable, options: Ban.Options = {}, reason?: string) {
    const body = Payload.write<RESTPutAPIGuildBanJSONBody>(options);
    await this.client.api.guilds //
      .banUser(this.#guild.id, Base[' resolveId'](user), body, { reason });
  }

  /**
   * Bans up to 200 users in one request.
   *
   * @returns The result includes `failedIds` for users who were already banned or could not be
   *   banned.
   */
  async bulkCreate(users: readonly User.Resolvable[], options: Ban.Options = {}, reason?: string) {
    const body = {
      ...Payload.write<RESTPutAPIGuildBanJSONBody>(options),
      user_ids: users.map((user) => Base[' resolveId'](user)),
    };

    const result = await this.client.api.guilds.bulkBanUsers(this.#guild.id, body, { reason });
    return { bannedIds: result.banned_users, failedIds: result.failed_users };
  }

  /** Lifts a user's ban. */
  async remove(user: User.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .unbanUser(this.#guild.id, Base[' resolveId'](user), { reason });
  }
}
