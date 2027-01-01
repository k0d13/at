import type { RawFile } from '@discordjs/rest';
import {
  type APISticker,
  type RESTPatchAPIGuildStickerJSONBody,
  StickerFormatType,
} from 'discord-api-types/v10';
import { StandardStickerError } from '#/errors/standard-sticker-error.js';
import type { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace PartialSticker {
  /** Minimum sticker data, including the sticker ID. */
  export type Data = Pick<APISticker, 'id'> & Partial<APISticker>;
}

/** A sticker with partial data, such as a sticker attached to a message. */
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

  /** Returns the sticker image URL. For Lottie stickers, the URL points to the animation JSON. */
  imageUrl() {
    if (this.format === StickerFormatType.Lottie)
      return this.client.rest.cdn.sticker(this.id, 'json');
    const extension = this.format === StickerFormatType.GIF ? 'gif' : 'png';
    return this.client.rest.cdn.sticker(this.id, extension);
  }

  override complete(): this is Sticker {
    return this instanceof Sticker;
  }

  /** Fetches the full sticker. */
  async fetch(): Promise<Sticker> {
    return this.client.fetchSticker(this.id);
  }
}

export namespace Sticker {
  /** Changes to an existing sticker. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildStickerJSONBody>;

  /** Options for creating a guild sticker. */
  export interface Options {
    /** Sticker name, 2 to 30 characters. */
    name: string;
    /** Empty or 2 to 100 characters. */
    description: string;
    /** Search terms that trigger sticker suggestions as users type. Maximum 200 characters. */
    tags: string;
    /** PNG, APNG, GIF or Lottie JSON file up to 512 KB. */
    file: RawFile;
  }
}

/** A sticker with the full data supplied by Discord. */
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
  /** Position of a standard sticker within its pack. */
  get sortValue() {
    return this['~data'].sort_value;
  }

  get packId() {
    return this['~data'].pack_id;
  }
  get available() {
    return this['~data'].available ?? true;
  }

  /** Guild that owns the sticker, or `undefined` for a standard sticker. */
  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~get'](user);
  }

  override async fetch() {
    const data = await this.client.api.stickers.get(this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Updates the sticker.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new sticker object. The original is unchanged.
   *
   * @throws If the sticker is a standard Discord sticker.
   */
  async edit(options: Sticker.EditOptions, reason?: string) {
    if (!this.guild)
      throw new StandardStickerError({
        stickerId: this.id,
        name: this.name,
      });
    return this.guild.stickers.edit(this, options, reason);
  }

  /**
   * Deletes the sticker.
   *
   * @throws If the sticker is a standard Discord sticker.
   */
  async delete(reason?: string) {
    if (!this.guild)
      throw new StandardStickerError({
        stickerId: this.id,
        name: this.name,
      });
    await this.guild.stickers.delete(this, reason);
  }
}
