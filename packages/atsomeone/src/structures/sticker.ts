import type { RawFile } from '@discordjs/rest';
import {
  type APISticker,
  type RESTPatchAPIGuildStickerJSONBody,
  StickerFormatType,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace PartialSticker {
  /** The least that is known of a sticker: its id. */
  export type Data = Pick<APISticker, 'id'> & Partial<APISticker>;
}

/** A sticker that Discord may have sent only some of, such as on a message. */
export class PartialSticker<
  Data extends PartialSticker.Data = PartialSticker.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return this['~data'].name ?? this.id;
  }

  get name(): Data['name'] {
    return this['~data'].name;
  }
  get format(): Data['format_type'] {
    return this['~data'].format_type;
  }

  /**
   * Get the URL of its image.
   *
   * A Lottie sticker has no image, so this is the JSON that describes one.
   */
  imageUrl() {
    if (this.format === StickerFormatType.Lottie)
      return this.client.rest.cdn.sticker(this.id, 'json');
    const extension = this.format === StickerFormatType.GIF ? 'gif' : 'png';
    return this.client.rest.cdn.sticker(this.id, extension);
  }

  override complete(): this is Sticker {
    return this instanceof Sticker;
  }

  /** Fetch the whole sticker. */
  async fetch(): Promise<Sticker> {
    return this.client.fetchSticker(this.id);
  }
}

export namespace Sticker {
  /** What to change on a sticker. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildStickerJSONBody>;

  /** A new guild sticker. */
  export interface Options {
    /** 2 to 30 characters */
    name: string;
    /** Empty, or 2 to 100 characters */
    description: string;
    /** Suggests the sticker as someone types, at most 200 characters */
    tags: string;
    /** A PNG, APNG, GIF or Lottie JSON file, at most 512 KB */
    file: RawFile;
  }
}

/** A sticker with everything Discord sends. */
export class Sticker extends PartialSticker<APISticker> {
  get type() {
    return this['~data'].type;
  }
  get description() {
    return this['~data'].description ?? undefined;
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

  /** Undefined for a standard sticker. */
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

  /**
   * Change the sticker.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   * @throws If it is a standard sticker
   */
  async edit(options: Sticker.EditOptions, reason?: string) {
    if (!this.guild) throw new Error('A standard sticker cannot be edited');

    const body = Payload.write<RESTPatchAPIGuildStickerJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSticker(this.guild.id, this.id, body, { reason });
    return this['~copy']()['~patch'](data);
  }

  /**
   * Delete the sticker.
   *
   * @throws If it is a standard sticker
   */
  async delete(reason?: string) {
    if (!this.guild) throw new Error('A standard sticker cannot be deleted');
    await this.client.api.guilds.deleteSticker(this.guild.id, this.id, { reason });
  }
}
