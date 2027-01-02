import { userMention } from '@discordjs/formatters';
import {
  type BaseImageURLOptions,
  calculateUserDefaultAvatarIndex,
  type ImageURLOptions,
} from '@discordjs/rest';
import type { APIUser, Snowflake } from 'discord-api-types/v10';
import { UserFlagsBitField } from '#/utils/bit-fields/user-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { Message } from './message.js';

export namespace PartialUser {
  /** Discord payload for a partial user. */
  export type Data = Pick<APIUser, 'id'> & Partial<APIUser>;
}

/** A user with limited data, sometimes only an ID. */
export class PartialUser<
  Data extends PartialUser.Data = PartialUser.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return userMention(this.id);
  }

  get username(): Data['username'] {
    return this[' data'].username;
  }
  get globalName(): Data['global_name'] {
    return this[' data'].global_name;
  }
  get discriminator(): Data['discriminator'] {
    return this[' data'].discriminator;
  }

  /**
   * Global display name, falling back to the username. Returns `undefined` if neither is available.
   */
  get displayName(): string | undefined {
    return this.globalName ?? this.username;
  }
  get avatar(): Data['avatar'] {
    return this[' data'].avatar;
  }

  /** Returns the user's custom avatar URL, if set. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this[' data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  /**
   * Returns the user's avatar URL, falling back to the default Discord avatar.
   *
   * @returns `undefined` if Discord omitted the avatar field.
   */
  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    if (this.avatar === undefined) return undefined;
    if (this.avatar) return this.avatarUrl(options);

    // Bots use the discriminator for their default avatar. Other users use the user ID
    const discriminator = Number(this.discriminator);
    const index = discriminator ? discriminator % 5 : calculateUserDefaultAvatarIndex(this.id);

    return this.client.rest.cdn.defaultAvatar(index);
  }

  get avatarDecoration(): Payload.Read<Data['avatar_decoration_data']> {
    return Payload.read<Data['avatar_decoration_data']>(this[' data'].avatar_decoration_data);
  }

  /** Returns the user's avatar decoration URL, if available. */
  avatarDecorationUrl() {
    const asset = this[' data'].avatar_decoration_data?.asset;
    return asset ? this.client.rest.cdn.avatarDecoration(asset) : undefined;
  }

  /** Collectibles the user displays, such as a nameplate. */
  get collectibles(): Payload.Read<Data['collectibles']> {
    return Payload.read<Data['collectibles']>(this[' data'].collectibles);
  }

  /** Guild whose tag the user displays beside their name. */
  get primaryGuild(): Payload.Read<Data['primary_guild']> {
    return Payload.read<Data['primary_guild']>(this[' data'].primary_guild);
  }

  /** Returns the badge URL of the user's guild tag, if available. */
  guildTagBadgeUrl(options?: BaseImageURLOptions) {
    const { identity_guild_id: id, badge } = this[' data'].primary_guild ?? {};
    return id && badge ? this.client.rest.cdn.guildTagBadge(id, badge, options) : undefined;
  }

  /** User banner. Discord includes banners and accent colours only when fetching a user. */
  get banner(): Data['banner'] {
    return this[' data'].banner;
  }

  /** Returns the user's banner URL, if available. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this[' data'].banner;
    return hash ? this.client.rest.cdn.banner(this.id, hash, options) : undefined;
  }

  get accentColor(): Data['accent_color'] {
    return this[' data'].accent_color;
  }
  get bot(): boolean | undefined {
    return this[' data'].bot;
  }

  /** Whether this is an official Discord account that sends urgent messages. */
  get system(): boolean | undefined {
    return this[' data'].system;
  }

  /** Email address. Only available through OAuth2 with the `email` scope. */
  get email(): Data['email'] {
    return this[' data'].email;
  }

  /** Whether the user has verified their email address. Requires the `email` scope. */
  get verified(): Data['verified'] {
    return this[' data'].verified;
  }

  /** Language the user chose for Discord. Only available through OAuth2. */
  get locale(): Data['locale'] {
    return this[' data'].locale;
  }

  /** Whether the user has two-factor authentication. Only available through OAuth2. */
  get mfaEnabled(): Data['mfa_enabled'] {
    return this[' data'].mfa_enabled;
  }

  /**
   * Nitro subscription. Only available through OAuth2, and always `None` unless Discord has approved
   * the application for the `identify.premium` scope.
   */
  get premiumType(): Data['premium_type'] {
    return this[' data'].premium_type;
  }

  override complete(): this is User {
    return this instanceof User;
  }

  /** Fetches the full user. */
  async fetch(): Promise<User> {
    return this.client.users.fetch(this, { force: true });
  }

  /** Returns the direct message channel with this user, creating it if necessary. */
  async createDM() {
    return this.client.users.createDM(this);
  }

  /** Sends the user a direct message. */
  async send(options: Message.Options) {
    return this.client.users.send(this, options);
  }
}

export namespace User {
  /** User or user ID. */
  export type Resolvable = Snowflake | PartialUser;
}

/** A Discord user independent of guild membership. */
export class User extends PartialUser<APIUser> {
  override get displayName() {
    return super.displayName!;
  }
  override displayAvatarUrl(options?: ImageURLOptions) {
    return super.displayAvatarUrl(options)!;
  }

  // Discord omits these for ordinary users
  override get bot() {
    return super.bot ?? false;
  }
  override get system() {
    return super.system ?? false;
  }

  get flags() {
    // Discord often sends only the public ones, such as on message authors
    const { flags, public_flags } = this[' data'];
    return new UserFlagsBitField(flags ?? public_flags);
  }

  override async fetch() {
    const data = await this.client.api.users.get(this.id);
    this[' patch'](data);
    return this;
  }
}
