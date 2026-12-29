import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type { APIStickerPack } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';
import { Sticker } from './sticker.js';

/** A pack of Discord's own stickers. */
export class StickerPack extends BaseSnowflake<APIStickerPack> {
  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get description() {
    return this['~data'].description;
  }

  get stickers() {
    const { stickers } = this['~data'];
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /** The sticker shown as its icon. */
  get coverStickerId() {
    return this['~data'].cover_sticker_id;
  }

  /** Get the URL of its banner, if it has one. */
  bannerUrl(options?: BaseImageURLOptions) {
    const id = this['~data'].banner_asset_id;
    return id ? this.client.rest.cdn.stickerPackBanner(id, options) : undefined;
  }

  /** Fetch the pack again. */
  async fetch() {
    const data = await this.client.api.stickers.getStickerPack(this.id);
    this['~patch'](data);
    return this;
  }
}
