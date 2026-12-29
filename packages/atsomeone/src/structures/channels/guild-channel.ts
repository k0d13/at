import { OverwriteType, type ChannelType, type Snowflake } from 'discord-api-types/v10';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Base } from '../base.js';
import type { PartialGuildMember } from '../guild-member.js';
import { PartialRole } from '../role.js';
import type { PartialUser } from '../user.js';
import { BaseChannel } from './base-channel.js';

export namespace GuildChannel {
  /** Who a permission overwrite is for. */
  export type PermissionTarget = PartialRole | PartialGuildMember | PartialUser;

  /** What to set in a permission overwrite. */
  export interface PermissionOptions {
    /** Permissions to allow */
    allow?: BitField.Resolvable<bigint>;
    /** Permissions to deny */
    deny?: BitField.Resolvable<bigint>;
  }
}

/** Any channel in a guild but threads, which go by the channel they are in. */
export abstract class GuildChannel<
  Type extends ChannelType | undefined = ChannelType,
> extends BaseChannel<Type> {
  get position() {
    return this['~data'].position;
  }

  /** What roles and members can do here, where it differs from the rest of the guild. */
  get permissionOverwrites() {
    return this['~data'].permission_overwrites?.map(({ id, type, allow, deny }) => ({
      id,
      type,
      allow: new PermissionsBitField(BigInt(allow)),
      deny: new PermissionsBitField(BigInt(deny)),
    }));
  }

  /**
   * Replace what was set for a role or member here.
   *
   * Anything in neither list is as it is for the rest of the guild.
   *
   * @param reason Shown in the audit log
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

  /** Remove the overwrite for a role or member. */
  async clearPermissions(target: Snowflake | GuildChannel.PermissionTarget, reason?: string) {
    const id = Base['~resolveId'](target);
    await this.client.api.channels.deletePermissionOverwrite(this.id, id, { reason });
  }
}
