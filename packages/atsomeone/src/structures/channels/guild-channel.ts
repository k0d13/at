import { OverwriteType, type ChannelType, type Snowflake } from 'discord-api-types/v10';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Base } from '../base.js';
import type { PartialGuildMember } from '../guild-member.js';
import { PartialRole } from '../role.js';
import type { PartialUser } from '../user.js';
import { BaseChannel } from './base-channel.js';

export namespace GuildChannel {
  /** Role, guild member or user targeted by a permission overwrite. */
  export type PermissionTarget = PartialRole | PartialGuildMember | PartialUser;

  /** Channel permission overwrite settings. */
  export interface PermissionOptions {
    /** Permissions this overwrite grants. */
    allow?: BitField.Resolvable<bigint>;
    /** Permissions this overwrite denies. */
    deny?: BitField.Resolvable<bigint>;
  }
}

/** Guild channels other than threads. Threads inherit permissions from their parent channel. */
export abstract class GuildChannel<
  Type extends ChannelType | undefined = ChannelType,
> extends BaseChannel<Type> {
  get position() {
    return this['~data'].position;
  }

  /** Channel-specific permission overrides for roles and members. */
  get permissionOverwrites() {
    return this['~data'].permission_overwrites?.map(({ id, type, allow, deny }) => ({
      id,
      type,
      allow: new PermissionsBitField(BigInt(allow)),
      deny: new PermissionsBitField(BigInt(deny)),
    }));
  }

  /**
   * Replaces the channel overwrite for a role or member. Permissions omitted from both lists
   * inherit from the remaining permission rules.
   *
   * @param reason Reason recorded in the audit log.
   */
  async setPermissions(
    target: GuildChannel.PermissionTarget,
    { allow = [], deny = [] }: GuildChannel.PermissionOptions,
    reason?: string,
  ) {
    const type = target instanceof PartialRole ? OverwriteType.Role : OverwriteType.Member;
    const body = {
      type,
      allow: PermissionsBitField.resolve(allow).toString(),
      deny: PermissionsBitField.resolve(deny).toString(),
    };

    await this.client.api.channels.editPermissionOverwrite(this.id, target.id, body, { reason });
  }

  /** Removes the permission overwrite for a role or member. */
  async clearPermissions(target: Snowflake | GuildChannel.PermissionTarget, reason?: string) {
    const id = Base['~resolveId'](target);
    await this.client.api.channels.deletePermissionOverwrite(this.id, id, { reason });
  }
}
