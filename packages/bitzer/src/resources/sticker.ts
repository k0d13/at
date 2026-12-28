import type { RawFile } from '@discordjs/rest';
import {
  type APISticker,
  type RESTPatchAPIGuildStickerJSONBody,
  type Snowflake,
  StickerFormatType,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Resource } from './resource.js';

export namespace PartialSticker {
  export type Data = Pick<APISticker, 'id'> & Partial<APISticker>;
}

export class PartialSticker<
  D extends PartialSticker.Data = PartialSticker.Data,
> extends Resource<D> {
  get id() {
    return this['~data'].id;
  }
  override toString() {
    return this['~data'].name ?? this.id;
  }

  get name(): D['name'] {
    return this['~data'].name;
  }
  get format(): D['format_type'] {
    return this['~data'].format_type;
  }

  // A Lottie sticker has no image, only JSON that describes one
  imageUrl() {
    if (this.format === StickerFormatType.Lottie)
      return this.client.rest.cdn.sticker(this.id, 'json');
    const extension = this.format === StickerFormatType.GIF ? 'gif' : 'png';
    return this.client.rest.cdn.sticker(this.id, extension);
  }

  complete(): this is Sticker {
    return this instanceof Sticker;
  }

  async fetch(): Promise<Sticker> {
    return this.client.fetchSticker(this.id);
  }
}

export namespace Sticker {
  export type Resolvable = Snowflake | PartialSticker;
  export type EditOptions = Payload.Body<RESTPatchAPIGuildStickerJSONBody>;

  export interface Options {
    name: string;
    description: string;
    tags: string;
    file: RawFile;
  }
}

export class Sticker extends PartialSticker<APISticker> {
  get type() {
    return this['~data'].type;
  }
  get description() {
    return this['~data'].description;
  }
  get tags() {
    return this['~data'].tags;
  }
  get packId() {
    return this['~data'].pack_id;
  }
  get available() {
    return this['~data'].available ?? true;
  }

  // Only a standard sticker has none
  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~add'](user);
  }

  override async fetch() {
    const data = await this.client.api.stickers.get(this.id);
    this['~patch'](data);
    return this;
  }

  async edit(options: Sticker.EditOptions, reason?: string) {
    if (!this.guild) throw new Error('A standard sticker cannot be edited');

    const body = Payload.write<RESTPatchAPIGuildStickerJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSticker(this.guild.id, this.id, body, { reason });
    this['~patch'](data);
    return this;
  }

  async delete(reason?: string) {
    if (!this.guild) throw new Error('A standard sticker cannot be deleted');
    await this.client.api.guilds.deleteSticker(this.guild.id, this.id, { reason });
  }
}
