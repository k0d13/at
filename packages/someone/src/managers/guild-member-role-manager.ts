import type { ReadonlyCollection } from '@discordjs/collection';
import type { Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { PartialGuildMember } from '#/structures/guild-member.js';
import type { Role } from '#/structures/role.js';
import { BaseManager } from './base-manager.js';

/** Manages the roles of one member. */
export class GuildMemberRoleManager extends BaseManager {
  readonly #member: PartialGuildMember;

  constructor(member: PartialGuildMember) {
    super(member.client);
    this.#member = member;
  }

  /** The member's roles that are in the guild's role cache. `member.roleIds` lists all of them. */
  get cache(): ReadonlyCollection<Snowflake, Role> {
    const { guild, roleIds = [] } = this.#member;
    return guild.roles.cache.filter(({ id }) => roleIds.includes(id));
  }

  /**
   * Checks whether the member has a role, without needing the role cache. Everyone has `@everyone`,
   * which `member.roleIds` leaves out.
   *
   * @returns `undefined` if Discord left the roles out of a partial member.
   */
  has(role: Role.Resolvable): boolean | undefined {
    const id = Base[' resolveId'](role);
    return id === this.#member.guild.id || this.#member.roleIds?.includes(id);
  }

  /**
   * Assigns a role to the member.
   *
   * @param reason Reason recorded in the audit log.
   */
  async add(role: Role.Resolvable, reason?: string) {
    await this.#member.guild.members.addRole(this.#member, role, reason);
  }

  /**
   * Replaces all the member's roles.
   *
   * @returns A new member object. The original is unchanged.
   */
  async set(roles: readonly Role.Resolvable[], reason?: string) {
    return this.#member.edit({ roles: roles.map((role) => Base[' resolveId'](role)) }, reason);
  }

  /** Removes a role from the member. */
  async remove(role: Role.Resolvable, reason?: string) {
    await this.#member.guild.members.removeRole(this.#member, role, reason);
  }
}
