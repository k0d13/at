import { roleMention } from '@discordjs/formatters';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type { APIRole, RESTPatchAPIGuildRoleJSONBody, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { WrongGuildError } from '#/errors/wrong-guild-error.js';
import type { BitField } from '#/utils/bit-fields/bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { RoleFlagsBitField } from '#/utils/bit-fields/role-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { PartialGuild } from './guild.js';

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
    return this[' data'].name;
  }
  get color(): Data['color'] {
    return this[' data'].color;
  }

  get hexColor(): string | undefined {
    if (this.color === undefined) return undefined;
    return `#${this.color.toString(16).padStart(6, '0')}`;
  }

  /** Primary colour, plus the secondary and tertiary colours of a gradient or holographic role. */
  get colors(): Payload.Read<Data['colors']> {
    return Payload.read<Data['colors']>(this[' data'].colors);
  }

  get permissions(): PermissionsBitField | undefined {
    const { permissions } = this[' data'];
    return permissions === undefined ? undefined : new PermissionsBitField(BigInt(permissions));
  }

  get icon(): Data['icon'] {
    return this[' data'].icon;
  }

  /** Returns the role's icon URL, if available. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].icon;
    return hash ? this.client.rest.cdn.roleIcon(this.id, hash, options) : undefined;
  }

  /** Unicode emoji used as the role icon, if any. */
  get unicodeEmoji(): Data['unicode_emoji'] {
    return this[' data'].unicode_emoji;
  }
  get position(): Data['position'] {
    return this[' data'].position;
  }
  get hoisted(): Data['hoist'] {
    return this[' data'].hoist;
  }
  get managed(): Data['managed'] {
    return this[' data'].managed;
  }
  get mentionable(): Data['mentionable'] {
    return this[' data'].mentionable;
  }

  /** What the role belongs to, or `undefined` for an ordinary role. */
  get tags() {
    const { tags } = this[' data'];
    if (!tags) return undefined;

    // Discord sends these flags as null when set and omits them otherwise
    return {
      botId: tags.bot_id,
      integrationId: tags.integration_id,
      subscriptionListingId: tags.subscription_listing_id,
      premiumSubscriber: tags.premium_subscriber !== undefined,
      availableForPurchase: tags.available_for_purchase !== undefined,
      guildConnections: tags.guild_connections !== undefined,
    };
  }

  override complete(): this is Role {
    return this instanceof Role;
  }

  /** Fetches the full role. */
  async fetch(): Promise<Role> {
    return this.guild.roles.fetch(this, { force: true });
  }

  /**
   * Updates the role.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new role object. The original is unchanged.
   */
  async edit(options: Role.Options, reason?: string) {
    return this.guild.roles.edit(this, options, reason);
  }

  /** Deletes the role. */
  async delete(reason?: string) {
    await this.guild.roles.delete(this, reason);
  }
}

export namespace Role {
  /** Role or role ID. */
  export type Resolvable = Snowflake | PartialRole;

  /** Options for creating or editing a role. Supply the icon as its contents or a data URI. */
  export type Options = Payload.Body<Omit<RESTPatchAPIGuildRoleJSONBody, 'permissions'>, 'icon'> & {
    permissions?: BitField.Resolvable<bigint>;
  };
}

/** A guild role. */
export class Role extends PartialRole<APIRole> {
  override get hexColor() {
    return super.hexColor!;
  }
  override get permissions() {
    return super.permissions!;
  }
  get flags() {
    return new RoleFlagsBitField(this[' data'].flags);
  }

  /**
   * Compares the position of two roles, such as for sorting. Older roles win ties and `@everyone`
   * always ranks last. To check what a member can moderate, use `member.outranks`.
   *
   * @returns A positive number if this role is higher, a negative number if it is lower, or 0 if both
   *   are the same role.
   * @throws If the role belongs to another guild.
   */
  comparePositionTo(role: Role) {
    if (role.guild.id !== this.guild.id)
      throw new WrongGuildError({
        resource: 'role',
        id: role.id,
        expected: this.guild.id,
        actual: role.guild.id,
      });

    if (role.id === this.id) return 0;
    if (role.id === this.guild.id) return 1;
    if (this.id === this.guild.id) return -1;
    return this.position - role.position || Number(BigInt(role.id) - BigInt(this.id));
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getRole(this.guild.id, this.id);
    this[' patch'](data);
    return this;
  }

  static ' body'({ permissions, ...options }: Role.Options): RESTPatchAPIGuildRoleJSONBody {
    return {
      ...Payload.write<RESTPatchAPIGuildRoleJSONBody>(options),
      permissions:
        permissions === undefined ? undefined : PermissionsBitField.resolve(permissions).toString(),
    };
  }
}
