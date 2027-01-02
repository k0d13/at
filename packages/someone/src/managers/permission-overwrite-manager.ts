import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import { OverwriteType, type Snowflake } from 'discord-api-types/v10';
import { MissingOverwriteTypeError } from '#/errors/missing-overwrite-type-error.js';
import { Base } from '#/structures/base.js';
import type { GuildChannel } from '#/structures/channels/guild-channel.js';
import type { PartialGuildMember } from '#/structures/guild-member.js';
import { PermissionOverwrite } from '#/structures/permission-overwrite.js';
import { PartialRole } from '#/structures/role.js';
import type { PartialUser } from '#/structures/user.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { BaseManager } from './base-manager.js';

export namespace PermissionOverwriteManager {
  /** Role, guild member or user targeted by a permission overwrite, its ID or an existing overwrite. */
  export type Target =
    | Snowflake
    | PartialRole
    | PartialGuildMember
    | PartialUser
    | PermissionOverwrite;

  /** What an ID given as the target belongs to. */
  export interface TargetOptions {
    /** Whether the ID is a role or a member. Not needed for `@everyone` or an object. */
    type?: OverwriteType;
  }
}

/** Manages the channel's permission overwrites for roles and members, keyed by role or user ID. */
export class PermissionOverwriteManager extends BaseManager {
  readonly #channel: GuildChannel<any>;

  constructor(channel: GuildChannel<any>) {
    super(channel.client);
    this.#channel = channel;
  }

  /** Overwrites from the latest channel data. Empty if Discord omitted them. */
  get cache(): ReadonlyCollection<Snowflake, PermissionOverwrite> {
    const { permission_overwrites: overwrites = [] } = this.#channel[' data'];
    return new Collection(
      overwrites.map((data) => [
        data.id,
        new PermissionOverwrite(this.client, data, this.#channel),
      ]),
    );
  }

  /**
   * Sets the overwrite for a role or member, replacing any existing one. Permissions omitted from
   * both lists inherit from the remaining permission rules. To change only some permissions, use
   * `edit`.
   *
   * @param reason Reason recorded in the audit log.
   * @returns The new overwrite. Existing objects are unchanged.
   * @throws If the target is an ID that needs a `type`.
   */
  async create(
    target: PermissionOverwriteManager.Target,
    {
      allow = [],
      deny = [],
      type,
    }: PermissionOverwrite.Options & PermissionOverwriteManager.TargetOptions,
    reason?: string,
  ) {
    const id = Base[' resolveId'](target);
    const body = {
      type: this.#typeOf(target, type),
      allow: PermissionsBitField.resolve(allow).toString(),
      deny: PermissionsBitField.resolve(deny).toString(),
    };

    await this.client.api.channels //
      .editPermissionOverwrite(this.#channel.id, id, body, { reason });
    return new PermissionOverwrite(this.client, { id, ...body }, this.#channel);
  }

  /**
   * Changes only the given permissions for a role or member, and keeps the rest of its overwrite.
   * Creates the overwrite if there is none. Fetches the channel first, as cached permissions may be
   * out of date.
   *
   * @param reason Reason recorded in the audit log.
   * @returns The new overwrite. Existing objects are unchanged.
   * @throws If the target is an ID that needs a `type` and has no overwrite yet.
   */
  async edit(
    target: PermissionOverwriteManager.Target,
    {
      allow = [],
      deny = [],
      inherit = [],
      type,
    }: PermissionOverwrite.EditOptions & PermissionOverwriteManager.TargetOptions,
    reason?: string,
  ) {
    const id = Base[' resolveId'](target);
    const channel = await this.client.api.channels.get(this.#channel.id);
    const overwrites = 'permission_overwrites' in channel ? channel.permission_overwrites : [];
    const data = overwrites?.find((overwrite) => overwrite.id === id);
    const current = data && new PermissionOverwrite(this.client, data, this.#channel);

    const changed = [allow, deny, inherit];
    const kept = {
      allow: current?.allow.remove(changed) ?? [],
      deny: current?.deny.remove(changed) ?? [],
    };
    return this.create(
      current ?? target,
      { allow: [kept.allow, allow], deny: [kept.deny, deny], type },
      reason,
    );
  }

  /** Removes the overwrite for a role or member. */
  async delete(target: PermissionOverwriteManager.Target, reason?: string) {
    await this.client.api.channels //
      .deletePermissionOverwrite(this.#channel.id, Base[' resolveId'](target), { reason });
  }

  #typeOf(target: PermissionOverwriteManager.Target, type?: OverwriteType) {
    if (target instanceof PermissionOverwrite) return target.type;
    if (typeof target === 'string') {
      // The @everyone role shares the guild's ID
      if (target === this.#channel.guildId) return OverwriteType.Role;
      if (type !== undefined) return type;
      throw new MissingOverwriteTypeError({ channelId: this.#channel.id, targetId: target });
    }
    return target instanceof PartialRole ? OverwriteType.Role : OverwriteType.Member;
  }
}
