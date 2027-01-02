import { Collection } from '@discordjs/collection';
import {
  type RESTGetAPIGuildRolePermissionsResult,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Role } from '#/structures/role.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Cache } from '#/utils/cache.js';
import { BaseManager } from './base-manager.js';

export namespace RoleManager {
  /** Position change for a guild role. */
  export interface Move {
    /** Role to move. */
    role: Role.Resolvable;
    /** New position in the ordering. */
    position: number;
  }
}

/** Manages the guild's roles. */
export class RoleManager extends BaseManager {
  readonly #guild: PartialGuild;
  readonly ' cache': Cache<Role>;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
    this[' cache'] = new Cache({
      limit: this.client[' limits'].roles,
      idOf: (data) => data.id,
      create: (data) => new Role(this.client, data, guild),
    });
  }

  /**
   * Cached roles. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this[' cache'].entries;
  }

  /** Returns a cached role or fetches it from Discord. */
  fetch(resolvable: Role.Resolvable, options?: BaseManager.FetchOptions): Promise<Role>;
  /** Fetches all guild roles. */
  fetch(): Promise<Collection<Snowflake, Role>>;
  async fetch(resolvable?: Role.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const { guilds } = this.client.api;
    if (resolvable !== undefined) {
      const id = Base[' resolveId'](resolvable);
      const cached = force ? undefined : this.cache.get(id);
      return cached ?? this[' cache'].add(await guilds.getRole(this.#guild.id, id));
    }

    const roles = await guilds.getRoles(this.#guild.id);
    return new Collection(roles.map((data) => [data.id, this[' cache'].add(data)]));
  }

  /** Fetches Discord's computed guild permissions for a role and @everyone. */
  async fetchPermissions(role: Role.Resolvable) {
    const result = (await this.client.rest.get(
      `${Routes.guild(this.#guild.id)}/permissions/role/${Base[' resolveId'](role)}`,
    )) as RESTGetAPIGuildRolePermissionsResult;
    return new PermissionsBitField(BigInt(result.permissions));
  }

  /** Counts members by role ID, excluding the `@everyone` role. */
  async fetchMemberCounts() {
    const counts = await this.client.api.guilds.getRoleMemberCounts(this.#guild.id);
    return new Collection<Snowflake, number>(Object.entries(counts));
  }

  /**
   * Creates a role.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: Role.Options = {}, reason?: string) {
    const data = await this.client.api.guilds //
      .createRole(this.#guild.id, Role[' body'](options), { reason });
    return this[' cache'].add(data);
  }

  /**
   * Updates a role.
   *
   * @returns A new role object. Existing objects are unchanged.
   */
  async edit(role: Role.Resolvable, options: Role.Options, reason?: string) {
    const data = await this.client.api.guilds //
      .editRole(this.#guild.id, Base[' resolveId'](role), Role[' body'](options), { reason });
    return this[' cache'].make(data);
  }

  /** Updates role positions. Only include the roles that need to move. */
  async setPositions(moves: readonly RoleManager.Move[], reason?: string) {
    const body = moves.map(({ role, position }) => ({ id: Base[' resolveId'](role), position }));
    await this.client.api.guilds.setRolePositions(this.#guild.id, body, { reason });
  }

  /** Deletes a role. */
  async delete(role: Role.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .deleteRole(this.#guild.id, Base[' resolveId'](role), { reason });
  }
}
