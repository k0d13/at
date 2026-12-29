import { roleMention } from '@discordjs/formatters';
import type { BaseImageURLOptions } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
import type { APIRole, RESTPatchAPIGuildRoleJSONBody, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { RoleFlagsBitField } from '#/utils/bit-fields/role-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import type { Guild, PartialGuild } from './guild.js';
import { Resource } from './resource.js';

export namespace PartialRole {
  export type Data = Pick<APIRole, 'id'> & Partial<APIRole>;
}

export class PartialRole<D extends PartialRole.Data = PartialRole.Data> extends Resource<D> {
  readonly guild: PartialGuild;

  constructor(client: Client, data: D, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
  }

  get id() {
    return this['~data'].id;
  }

  override toString() {
    if (this.id === this.guild.id) return '@everyone';
    return roleMention(this.id);
  }

  get name(): D['name'] {
    return this['~data'].name;
  }
  get color(): D['color'] {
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

  get icon(): D['icon'] {
    return this['~data'].icon;
  }

  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.roleIcon(this.id, hash, options) : undefined;
  }

  // What it has if its icon is a standard emoji
  get unicodeEmoji(): D['unicode_emoji'] {
    return this['~data'].unicode_emoji;
  }
  get position(): D['position'] {
    return this['~data'].position;
  }
  get hoisted(): D['hoist'] {
    return this['~data'].hoist;
  }
  get managed(): D['managed'] {
    return this['~data'].managed;
  }
  get mentionable(): D['mentionable'] {
    return this['~data'].mentionable;
  }
  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  complete(): this is Role {
    return this instanceof Role;
  }

  async fetch(): Promise<Role> {
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return guild.roles.fetch(this.id);
  }

  async edit(options: Role.Options, reason?: string) {
    const data = await this.client.api.guilds //
      .editRole(this.guild.id, this.id, Role['~body'](options), { reason });
    this['~patch'](data as Partial<D>);
    return this;
  }

  async delete(reason?: string) {
    await this.client.api.guilds.deleteRole(this.guild.id, this.id, { reason });
    if (this.guild.complete()) this.guild.roles['~remove'](this.id);
  }
}

export namespace Role {
  export type Resolvable = Snowflake | PartialRole;
  export type Options = Payload.Body<Omit<RESTPatchAPIGuildRoleJSONBody, 'permissions'>> & {
    permissions?: BitField.Resolvable<bigint>;
  };
}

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
