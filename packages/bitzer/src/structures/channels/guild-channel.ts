import { OverwriteType, type ChannelType, type Snowflake } from 'discord-api-types/v10';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Base } from '../base.js';
import type { PartialGuildMember } from '../guild-member.js';
import { PartialRole } from '../role.js';
import type { PartialUser } from '../user.js';
import { BaseChannel } from './base-channel.js';

export namespace GuildChannel {
  export type PermissionTarget = PartialRole | PartialGuildMember | PartialUser;

  export interface PermissionOptions {
    allow?: BitField.Resolvable<bigint>;
    deny?: BitField.Resolvable<bigint>;
  }
}

// Any in a guild but threads, which go by the channel they are in
export abstract class GuildChannel<
  Type extends ChannelType = ChannelType,
> extends BaseChannel<Type> {
  get position() {
    return this['~data'].position;
  }

  // What roles and members can do here, where it differs from the rest of the guild
  get permissionOverwrites() {
    return this['~data'].permission_overwrites?.map(({ id, type, allow, deny }) => ({
      id,
      type,
      allow: new PermissionsBitField(BigInt(allow)),
      deny: new PermissionsBitField(BigInt(deny)),
    }));
  }

  // Replaces what was set for them. Anything in neither list is as it is for the rest of the guild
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

  async clearPermissions(target: Snowflake | GuildChannel.PermissionTarget, reason?: string) {
    const id = Base['~resolveId'](target);
    await this.client.api.channels.deletePermissionOverwrite(this.id, id, { reason });
  }
}
