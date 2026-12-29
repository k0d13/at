import { userMention } from '@discordjs/formatters';
import { calculateUserDefaultAvatarIndex, type ImageURLOptions } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
import type { APIUser, Snowflake } from 'discord-api-types/v10';
import { UserFlagsBitField } from '#/utils/bit-fields/user-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { DMChannel } from './channels/dm-channel.js';
import type { Message } from './message.js';

export namespace PartialUser {
  export type Data = Pick<APIUser, 'id'> & Partial<APIUser>;
}

export class PartialUser<D extends PartialUser.Data = PartialUser.Data> extends Base<D> {
  get id() {
    return this['~data'].id;
  }
  override toString() {
    return userMention(this.id);
  }

  get username(): D['username'] {
    return this['~data'].username;
  }
  get globalName(): D['global_name'] {
    return this['~data'].global_name;
  }
  get discriminator(): D['discriminator'] {
    return this['~data'].discriminator;
  }

  // Undefined if Discord only sent an id
  get displayName(): string | undefined {
    return this.globalName ?? this.username;
  }
  get avatar(): D['avatar'] {
    return this['~data'].avatar;
  }

  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash ? this.client.rest.cdn.avatar(this.id, hash, options) : undefined;
  }

  // The avatar people see, which is one of Discord's own if they have not set one
  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    if (this.avatar === undefined) return undefined;
    if (this.avatar) return this.avatarUrl(options);

    // Only bots still have a discriminator, and theirs decides it
    const discriminator = Number(this.discriminator);
    const index = discriminator ? discriminator % 5 : calculateUserDefaultAvatarIndex(this.id);

    return this.client.rest.cdn.defaultAvatar(index);
  }

  get avatarDecoration(): Payload.Read<D['avatar_decoration_data']> {
    return Payload.read<D['avatar_decoration_data']>(this['~data'].avatar_decoration_data);
  }

  avatarDecorationUrl() {
    const asset = this['~data'].avatar_decoration_data?.asset;
    return asset ? this.client.rest.cdn.avatarDecoration(asset) : undefined;
  }

  // Discord only sends banners and accent colours with users you fetch
  get banner(): D['banner'] {
    return this['~data'].banner;
  }

  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash ? this.client.rest.cdn.banner(this.id, hash, options) : undefined;
  }

  get accentColor(): D['accent_color'] {
    return this['~data'].accent_color;
  }
  get bot(): boolean | undefined {
    return this['~data'].bot;
  }
  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  complete(): this is User {
    return this instanceof User;
  }

  async fetch(): Promise<User> {
    return this.client.users.fetch(this.id);
  }

  async createDM() {
    const data = await this.client.api.users.createDM(this.id);
    return this.client.channels['~add'](data) as DMChannel;
  }

  async send(options: Message.Options) {
    const channel = await this.createDM();
    return channel.send(options);
  }
}

export namespace User {
  export type Resolvable = Snowflake | PartialUser;
}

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
