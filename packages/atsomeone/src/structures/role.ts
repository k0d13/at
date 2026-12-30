import { roleMention } from '@discordjs/formatters';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type { APIRole, RESTPatchAPIGuildRoleJSONBody, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { RoleFlagsBitField } from '#/utils/bit-fields/role-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { Guild, PartialGuild } from './guild.js';

export namespace PartialRole {
  /** Discord payload for a partial role. */
  export type Data = Pick<APIRole, 'id'> & Partial<APIRole>;
}

/** A role with limited data, sometimes only an ID. */
export class PartialRole<
  Data extends PartialRole.Data = PartialRole.Data,
> extends BaseSnowflake<Data> {
  readonly guild: PartialGuild;

  constructor(client: Client, data: Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
  }

  override toString() {
    if (this.id === this.guild.id) return '@everyone';
    return roleMention(this.id);
  }

  get name(): Data['name'] {
    return this['~data'].name;
  }
  get color(): Data['color'] {
    return this['~data'].color;
  }

  get hexColor(): string | undefined {
    if (this.color === undefined) return undefined;
    return `#${this.color.toString(16).padStart(6, '0')}`;
  }

  get permissions(): PermissionsBitField | undefined {
    const { permissions } = this['~data'];
    return permissions === undefined ? undefined : new PermissionsBitField(BigInt(permissions));
  }

  get icon(): Data['icon'] {
    return this['~data'].icon;
  }

  /** Returns the role's icon URL, if available. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.roleIcon(this.id, hash, options) : undefined;
  }

  /** Unicode emoji used as the role icon, if any. */
  get unicodeEmoji(): Data['unicode_emoji'] {
    return this['~data'].unicode_emoji;
  }
  get position(): Data['position'] {
    return this['~data'].position;
  }
  get hoisted(): Data['hoist'] {
    return this['~data'].hoist;
  }
  get managed(): Data['managed'] {
    return this['~data'].managed;
  }
  get mentionable(): Data['mentionable'] {
    return this['~data'].mentionable;
  }
  override complete(): this is Role {
    return this instanceof Role;
  }

  /** Fetches the full role. Fetches the guild first if it is partial. */
  async fetch(): Promise<Role> {
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return guild.roles['~add'](await this.client.api.guilds.getRole(guild.id, this.id));
  }

  /**
   * Updates the role.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new role object. The original is unchanged.
   */
  async edit(options: Role.Options, reason?: string) {
    const data = await this.client.api.guilds //
      .editRole(this.guild.id, this.id, Role['~body'](options), { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /** Deletes the role. */
  async delete(reason?: string) {
    await this.client.api.guilds.deleteRole(this.guild.id, this.id, { reason });
  }
}

export namespace Role {
  /** Role or role ID. */
  export type Resolvable = Snowflake | PartialRole;

  /** Options for creating or editing a role. */
  export type Options = Payload.Body<Omit<RESTPatchAPIGuildRoleJSONBody, 'permissions'>> & {
    permissions?: BitField.Resolvable<bigint>;
  };
}

/** A guild role. */
export class Role extends PartialRole<APIRole> {
  declare readonly guild: Guild;

  constructor(client: Client, data: APIRole, guild: Guild) {
    super(client, data, guild);
  }

  override get hexColor() {
    return super.hexColor!;
  }
  override get permissions() {
    return super.permissions!;
  }
  get flags() {
    return new RoleFlagsBitField(this['~data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getRole(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }

  static '~body'({ permissions, ...options }: Role.Options): RESTPatchAPIGuildRoleJSONBody {
    return {
      ...Payload.write<RESTPatchAPIGuildRoleJSONBody>(options),
      permissions:
        permissions === undefined ? undefined : PermissionsBitField.resolve(permissions).toString(),
    };
  }
}
