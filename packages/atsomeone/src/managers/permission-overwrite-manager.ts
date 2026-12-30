import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import { OverwriteType, type Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { GuildChannel } from '#/structures/channels/guild-channel.js';
import type { PartialGuildMember } from '#/structures/guild-member.js';
import { PermissionOverwrite } from '#/structures/permission-overwrite.js';
import { PartialRole } from '#/structures/role.js';
import type { PartialUser } from '#/structures/user.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { BaseManager } from './base-manager.js';

export namespace PermissionOverwriteManager {
  /** Role, guild member or user targeted by a permission overwrite, or an existing overwrite. */
  export type Target = PartialRole | PartialGuildMember | PartialUser | PermissionOverwrite;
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
    const { permission_overwrites: overwrites = [] } = this.#channel['~data'];
    return new Collection(
      overwrites.map((data) => [
        data.id,
        new PermissionOverwrite(this.client, data, this.#channel),
      ]),
    );
  }

  /**
   * Sets the overwrite for a role or member, replacing any existing one. Permissions omitted from
   * both lists inherit from the remaining permission rules.
   *
   * @param reason Reason recorded in the audit log.
   * @returns The new overwrite. Existing objects are unchanged.
   */
  async create(
    target: PermissionOverwriteManager.Target,
    { allow = [], deny = [] }: PermissionOverwrite.Options,
    reason?: string,
  ) {
    const body = {
      type: this.#typeOf(target),
      allow: PermissionsBitField.resolve(allow).toString(),
      deny: PermissionsBitField.resolve(deny).toString(),
    };

    await this.client.api.channels //
      .editPermissionOverwrite(this.#channel.id, target.id, body, { reason });
    return new PermissionOverwrite(this.client, { id: target.id, ...body }, this.#channel);
  }

  /** Removes the overwrite for a role or member. */
  async delete(target: Snowflake | PermissionOverwriteManager.Target, reason?: string) {
    await this.client.api.channels //
      .deletePermissionOverwrite(this.#channel.id, Base['~resolveId'](target), { reason });
  }

  #typeOf(target: PermissionOverwriteManager.Target) {
    if (target instanceof PermissionOverwrite) return target.type;
    return target instanceof PartialRole ? OverwriteType.Role : OverwriteType.Member;
  }
}
