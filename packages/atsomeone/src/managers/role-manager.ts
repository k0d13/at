import { Collection } from '@discordjs/collection';
import type { APIRole, Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { Guild } from '#/structures/guild.js';
import { Role } from '#/structures/role.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's roles. */
export class RoleManager extends BaseManager<Role> {
  readonly #guild: Guild;

  constructor(guild: Guild) {
    super(guild.client, guild.client['~limits'].roles);
    this.#guild = guild;
  }

  '~idOf'(data: APIRole) {
    return data.id;
  }
  '~create'(data: APIRole) {
    return new Role(this.client, data, this.#guild);
  }

  /** Returns a cached role or fetches it from Discord. */
  fetch(resolvable: Role.Resolvable, options?: BaseManager.FetchOptions): Promise<Role>;
  /** Fetches all guild roles. */
  fetch(): Promise<Collection<Snowflake, Role>>;
  async fetch(resolvable?: Role.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const { guilds } = this.client.api;
    if (resolvable !== undefined) {
      const id = Base['~resolveId'](resolvable);
      const cached = force ? undefined : this.cache.get(id);
      return cached ?? this['~add'](await guilds.getRole(this.#guild.id, id));
    }

    const roles = await guilds.getRoles(this.#guild.id);
    return new Collection(roles.map((data) => [data.id, this['~add'](data)]));
  }
}
