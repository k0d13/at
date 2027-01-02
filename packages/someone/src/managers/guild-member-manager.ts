import { Collection } from '@discordjs/collection';
import { DiscordAPIError } from '@discordjs/rest';
import {
  RESTJSONErrorCodes,
  Routes,
  type RESTGetAPIGuildMemberPermissionsResult,
  type RESTPatchAPICurrentGuildMemberJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { GuildMember, PartialGuildMember } from '#/structures/guild-member.js';
import type { PartialGuild } from '#/structures/guild.js';
import type { Role } from '#/structures/role.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Cache } from '#/utils/cache.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

export namespace GuildMemberManager {
  /** Member fetch limits. */
  export interface FetchOptions {
    /** Maximum number of members to return. */
    limit?: number;
  }

  /** Guild-specific profile settings for the bot. */
  export type EditMeOptions = Payload.Body<
    RESTPatchAPICurrentGuildMemberJSONBody,
    'avatar' | 'banner'
  >;

  /** Criteria for pruning inactive guild members. */
  export interface PruneOptions {
    /** Inactivity threshold in days, from 1 to 30. Defaults to 7. */
    days?: number;
    /** Additional roles whose members are eligible for pruning. */
    roles?: readonly Role.Resolvable[];
  }

  export interface BeginPruneOptions extends PruneOptions {
    /** Return the number removed. Defaults to false to avoid timeouts in large guilds. */
    computePruneCount?: boolean;
  }
}

/** Manages the guild's members. */
export class GuildMemberManager extends BaseManager {
  readonly ' guild': PartialGuild;
  readonly ' cache': Cache<GuildMember>;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this[' guild'] = guild;
    this[' cache'] = new Cache({
      limit: this.client[' limits'].members,
      idOf: (data) => data.user.id,
      create: (data) => new GuildMember(this.client, data, guild),
    });
  }

  /**
   * Cached members. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this[' cache'].entries;
  }

  /**
   * Returns a cached member or fetches one from Discord. Without the `GuildMembers` intent, use
   * `force` to avoid stale roles or permissions.
   */
  fetch(
    resolvable: GuildMember.Resolvable,
    options?: BaseManager.FetchOptions,
  ): Promise<GuildMember>;
  /**
   * Returns several members, keyed by user ID and leaving out users who are not in the guild. Sends
   * one HTTP request per uncached member, or one per 100 over a connected `Gateway`.
   */
  fetch(
    resolvables: readonly GuildMember.Resolvable[],
    options?: BaseManager.FetchOptions,
  ): Promise<Collection<Snowflake, GuildMember>>;
  /**
   * Fetches guild members in batches of 1,000. Omit `limit` to fetch all members, which takes one
   * request over a `Gateway` connected with the `GuildMembers` intent.
   */
  fetch(options?: GuildMemberManager.FetchOptions): Promise<Collection<Snowflake, GuildMember>>;
  async fetch(
    target:
      | GuildMember.Resolvable
      | readonly GuildMember.Resolvable[]
      | GuildMemberManager.FetchOptions = {},
    options: BaseManager.FetchOptions = {},
  ) {
    if (typeof target === 'string' || target instanceof PartialGuildMember) {
      const id = Base[' resolveId'](target);
      const cached = options.force ? undefined : this.cache.get(id);
      return (
        cached ?? this[' cache'].add(await this.client.api.guilds.getMember(this[' guild'].id, id))
      );
    }

    if (Array.isArray(target)) return this.#fetchMany(target, options);
    return this.#fetchAll(target as GuildMemberManager.FetchOptions);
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
      .searchForMembers(this[' guild'].id, { query, limit });
    return new Collection(members.map((data) => [data.user.id, this[' cache'].add(data)]));
  }

  /** Fetches Discord's computed guild permissions for a member. */
  async fetchPermissions(member: GuildMember.Resolvable) {
    const result = (await this.client.rest.get(
      `${Routes.guild(this[' guild'].id)}/permissions/member/${Base[' resolveId'](member)}`,
    )) as RESTGetAPIGuildMemberPermissionsResult;
    return new PermissionsBitField(BigInt(result.permissions));
  }

  /** Estimates how many members `prune` would remove. */
  async fetchPruneCount({ days, roles }: GuildMemberManager.PruneOptions = {}) {
    const { pruned } = await this.client.api.guilds.getPruneCount(this[' guild'].id, {
      days,
      include_roles: roles?.map((role) => Base[' resolveId'](role)).join(','),
    });
    return pruned;
  }

  /**
   * Updates a member.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new member object. Existing objects are unchanged.
   */
  async edit(member: GuildMember.Resolvable, options: GuildMember.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .editMember(this[' guild'].id, Base[' resolveId'](member), Payload.write(options), {
        reason,
      });
    return this[' cache'].make(data);
  }

  /**
   * Updates the bot's guild profile. Supply images as their contents or data URIs.
   *
   * @returns A new member object, which includes the current `bio`. Existing objects are unchanged.
   */
  async editMe(options: GuildMemberManager.EditMeOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPICurrentGuildMemberJSONBody>(options);
    const data = await this.client.api.users //
      .editCurrentGuildMember(this[' guild'].id, body, { reason });
    return this[' cache'].make(data);
  }

  /** Assigns a role to a member. */
  async addRole(member: GuildMember.Resolvable, role: Role.Resolvable, reason?: string) {
    const [memberId, roleId] = [Base[' resolveId'](member), Base[' resolveId'](role)];
    await this.client.api.guilds //
      .addRoleToMember(this[' guild'].id, memberId, roleId, { reason });
  }

  /** Removes a role from a member. */
  async removeRole(member: GuildMember.Resolvable, role: Role.Resolvable, reason?: string) {
    const [memberId, roleId] = [Base[' resolveId'](member), Base[' resolveId'](role)];
    await this.client.api.guilds //
      .removeRoleFromMember(this[' guild'].id, memberId, roleId, { reason });
  }

  /** Kicks a member from the guild. */
  async kick(member: GuildMember.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .removeMember(this[' guild'].id, Base[' resolveId'](member), { reason });
  }

  /**
   * Removes inactive members after the specified number of days, defaulting to 7. Members with
   * assigned roles are exempt unless all their roles are included in the request.
   */
  async prune(
    { days, roles, computePruneCount = false }: GuildMemberManager.BeginPruneOptions = {},
    reason?: string,
  ) {
    const body = {
      days,
      include_roles: roles?.map((role) => Base[' resolveId'](role)),
      compute_prune_count: computePruneCount,
    };
    const { pruned } = await this.client.api.guilds.beginPrune(this[' guild'].id, body, { reason });
    return pruned;
  }

  async #fetchMany(
    resolvables: readonly GuildMember.Resolvable[],
    options: BaseManager.FetchOptions,
  ) {
    const ids = new Set(resolvables.map((resolvable) => Base[' resolveId'](resolvable)));
    const found = await Promise.all([...ids].map((id) => this.#fetchIfPresent(id, options)));
    return new Collection(found.flatMap((member) => (member ? [[member.id, member]] : [])));
  }

  async #fetchIfPresent(id: Snowflake, options: BaseManager.FetchOptions) {
    try {
      return await this.fetch(id, options);
    } catch (error) {
      const codes: unknown[] = [RESTJSONErrorCodes.UnknownMember, RESTJSONErrorCodes.UnknownUser];
      if (error instanceof DiscordAPIError && codes.includes(error.code)) return undefined;
      throw error;
    }
  }

  async #fetchAll({ limit = Infinity }: GuildMemberManager.FetchOptions) {
    const members = new Collection<Snowflake, GuildMember>();

    while (members.size < limit) {
      // Discord returns at most 1,000 members per request
      const size = Math.min(limit - members.size, 1000);
      const page = await this.client.api.guilds.getMembers(this[' guild'].id, {
        limit: size,
        after: members.lastKey(),
      });

      for (const data of page) members.set(data.user.id, this[' cache'].add(data));
      if (page.length < size) break;
    }

    return members;
  }
}
