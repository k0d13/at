import type { APIOverwrite } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Base } from './base.js';
import type { GuildChannel } from './channels/guild-channel.js';

export namespace PermissionOverwrite {
  /** Permissions to allow and deny in a channel. */
  export interface Options {
    /** Permissions this overwrite grants. */
    allow?: BitField.Resolvable<bigint>;
    /** Permissions this overwrite denies. */
    deny?: BitField.Resolvable<bigint>;
  }

  /** Permissions to change in an existing overwrite. */
  export interface EditOptions extends Options {
    /** Permissions to neither grant nor deny. */
    inherit?: BitField.Resolvable<bigint>;
  }
}

/** Channel-specific permissions for one role or member. */
export class PermissionOverwrite extends Base<APIOverwrite> {
  readonly channel: GuildChannel<any>;

  constructor(client: Client, data: APIOverwrite, channel: GuildChannel<any>) {
    super(client, data);
    this.channel = channel;
  }

  /** Role or user ID. */
  get id() {
    return this[' data'].id;
  }

  /** Whether this overwrite applies to a role or a member. */
  get type() {
    return this[' data'].type;
  }
  get allow() {
    return new PermissionsBitField(BigInt(this[' data'].allow));
  }
  get deny() {
    return new PermissionsBitField(BigInt(this[' data'].deny));
  }

  /**
   * Changes only the given permissions and keeps the rest. Fetches the channel first, as this object
   * may be out of date.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new overwrite object. The original is unchanged.
   */
  async edit(options: PermissionOverwrite.EditOptions, reason?: string) {
    return this.channel.permissionOverwrites.edit(this, options, reason);
  }

  /** Removes the overwrite. */
  async delete(reason?: string) {
    await this.channel.permissionOverwrites.delete(this, reason);
  }
}
