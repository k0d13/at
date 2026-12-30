import { userMention } from '@discordjs/formatters';
import { calculateUserDefaultAvatarIndex, type ImageURLOptions } from '@discordjs/rest';
import type { APIUser, Snowflake } from 'discord-api-types/v10';
import { UserFlagsBitField } from '#/utils/bit-fields/user-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { DMChannel } from './channels/dm-channel.js';
import type { Message } from './message.js';

export namespace PartialUser {
  /** What Discord sends of a partial user. */
  export type Data = Pick<APIUser, 'id'> & Partial<APIUser>;
}

/** A user with only some of their data, which may be no more than their id. */
export class PartialUser<
  Data extends PartialUser.Data = PartialUser.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return userMention(this.id);
  }

  get username(): Data['username'] {
    return this['~data'].username;
  }
  get globalName(): Data['global_name'] {
    return this['~data'].global_name;
  }
  get discriminator(): Data['discriminator'] {
    return this['~data'].discriminator;
  }

  /** Undefined if Discord only sent an id. */
  get displayName(): string | undefined {
    return this.globalName ?? this.username;
  }
  get avatar(): Data['avatar'] {
    return this['~data'].avatar;
  }

  /** Get the URL of their own avatar, if they have set one. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  /**
   * Get the URL of the avatar people see, one of Discord's own if they have not set one.
   *
   * @returns Undefined if Discord did not say whether they have one
   */
  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    if (this.avatar === undefined) return undefined;
    if (this.avatar) return this.avatarUrl(options);

    // Only bots still have a discriminator, and theirs decides it
    const discriminator = Number(this.discriminator);
    const index = discriminator ? discriminator % 5 : calculateUserDefaultAvatarIndex(this.id);

    return this.client.rest.cdn.defaultAvatar(index);
  }

  get avatarDecoration(): Payload.Read<Data['avatar_decoration_data']> {
    return Payload.read<Data['avatar_decoration_data']>(this['~data'].avatar_decoration_data);
  }

  /** Get the URL of their avatar decoration, if they have one. */
  avatarDecorationUrl() {
    const asset = this['~data'].avatar_decoration_data?.asset;
    return asset ? this.client.rest.cdn.avatarDecoration(asset) : undefined;
  }

  /** Discord only sends banners and accent colours with users you fetch. */
  get banner(): Data['banner'] {
    return this['~data'].banner;
  }

  /** Get the URL of their banner, if there is one. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash ? this.client.rest.cdn.banner(this.id, hash, options) : undefined;
  }

  get accentColor(): Data['accent_color'] {
    return this['~data'].accent_color;
  }
  get bot(): boolean | undefined {
    return this['~data'].bot;
  }
  override complete(): this is User {
    return this instanceof User;
  }

  /** Fetch the whole user. */
  async fetch(): Promise<User> {
    return this.client.users['~add'](await this.client.api.users.get(this.id));
  }

  /** Get the direct message channel with them, creating it if there is none. */
  async createDM() {
    const data = await this.client.api.users.createDM(this.id);
    return this.client.channels['~add'](data) as DMChannel;
  }

  /** Send them a direct message. */
  async send(options: Message.Options) {
    const channel = await this.createDM();
    return channel.send(options);
  }
}

export namespace User {
  /** A user, or their id. */
  export type Resolvable = Snowflake | PartialUser;
}

/** A Discord user, outside of any guild. */
export class User extends PartialUser<APIUser> {
  override get displayName() {
    return super.displayName!;
  }
  override displayAvatarUrl(options?: ImageURLOptions) {
    return super.displayAvatarUrl(options)!;
  }

  // Discord leaves it out for people
  override get bot() {
    return super.bot ?? false;
  }
  get flags() {
    return new UserFlagsBitField(this['~data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.users.get(this.id);
    this['~patch'](data);
    return this;
  }
}
