import { Collection } from '@discordjs/collection';
import type { APIRole, Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { Guild } from '#/structures/guild.js';
import { type PartialRole, Role } from '#/structures/role.js';
import { BaseManager } from './base-manager.js';

/** The roles of a guild. */
export class RoleManager extends BaseManager<Role, PartialRole> {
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

  /** Fetch a role. */
  fetch(resolvable: Role.Resolvable): Promise<Role>;
  /** Fetch every role. */
  fetch(): Promise<Collection<Snowflake, Role>>;
  async fetch(resolvable?: Role.Resolvable) {
    const { guilds } = this.client.api;
    if (resolvable !== undefined)
      return this['~add'](await guilds.getRole(this.#guild.id, Base['~resolveId'](resolvable)));

    const roles = await guilds.getRoles(this.#guild.id);
    return new Collection(roles.map((data) => [data.id, this['~add'](data)]));
  }
}
