import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type { APIStickerPack } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';
import { Sticker } from './sticker.js';

/** A pack of standard Discord stickers. */
export class StickerPack extends BaseSnowflake<APIStickerPack> {
  override toString() {
    return this.name;
  }

  get name() {
    return this[' data'].name;
  }
  get description() {
    return this[' data'].description;
  }

  get skuId() {
    return this[' data'].sku_id;
  }

  get stickers() {
    const { stickers } = this[' data'];
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /** ID of the sticker used as the pack icon. */
  get coverStickerId() {
    return this[' data'].cover_sticker_id;
  }

  /** Returns the pack's banner URL, if available. */
  bannerUrl(options?: BaseImageURLOptions) {
    const id = this[' data'].banner_asset_id;
    return id ? this.client.rest.cdn.stickerPackBanner(id, options) : undefined;
  }

  /** Fetches the latest sticker pack data. */
  async fetch() {
    const data = await this.client.api.stickers.getStickerPack(this.id);
    this[' patch'](data);
    return this;
  }
}
