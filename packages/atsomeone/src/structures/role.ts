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
  /** What Discord sends of a partial role. */
  export type Data = Pick<APIRole, 'id'> & Partial<APIRole>;
}

/** A role with only some of its data, which may be no more than its id. */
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

  /** Get the URL of its icon, if it has one. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.roleIcon(this.id, hash, options) : undefined;
  }

  /** What it has if its icon is a standard emoji. */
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

  /** Fetch the whole role, fetching the guild first if it is partial. */
  async fetch(): Promise<Role> {
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return guild.roles['~add'](await this.client.api.guilds.getRole(guild.id, this.id));
  }

  /**
   * Change the role.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Role.Options, reason?: string) {
    const data = await this.client.api.guilds //
      .editRole(this.guild.id, this.id, Role['~body'](options), { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /** Delete the role. */
  async delete(reason?: string) {
    await this.client.api.guilds.deleteRole(this.guild.id, this.id, { reason });
  }
}

export namespace Role {
  /** A role, or its id. */
  export type Resolvable = Snowflake | PartialRole;

  /** What a role can be given when creating or changing it. */
  export type Options = Payload.Body<Omit<RESTPatchAPIGuildRoleJSONBody, 'permissions'>> & {
    permissions?: BitField.Resolvable<bigint>;
  };
}

/** A role in a guild. */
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
