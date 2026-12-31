import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { RESTPatchAPIGuildStickerJSONBody, Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { PartialGuild } from '#/structures/guild.js';
import { type PartialSticker, Sticker } from '#/structures/sticker.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's stickers. */
export class StickerManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Stickers from the latest guild data. Empty if Discord omitted them. */
  get cache(): ReadonlyCollection<Snowflake, Sticker> {
    const { stickers = [] } = this.#guild['~data'];
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /** Returns a sticker from the cached guild or fetches it from Discord. */
  fetch(sticker: Snowflake | PartialSticker, options?: BaseManager.FetchOptions): Promise<Sticker>;
  /** Fetches all guild stickers. */
  fetch(): Promise<Collection<Snowflake, Sticker>>;
  async fetch(sticker?: Snowflake | PartialSticker, { force }: BaseManager.FetchOptions = {}) {
    const { guilds } = this.client.api;
    if (sticker !== undefined) {
      const id = Base['~resolveId'](sticker);
      const cached = !force && this.#guild['~isCached']() ? this.cache.get(id) : undefined;
      return cached ?? new Sticker(this.client, await guilds.getSticker(this.#guild.id, id));
    }

    const stickers = await guilds.getStickers(this.#guild.id);
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /**
   * Creates a sticker.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: Sticker.Options, reason?: string) {
    const data = await this.client.api.guilds.createSticker(this.#guild.id, options, { reason });
    return new Sticker(this.client, data);
  }

  /**
   * Updates a sticker.
   *
   * @returns A new sticker object. Existing objects are unchanged.
   */
  async edit(sticker: Snowflake | PartialSticker, options: Sticker.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildStickerJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSticker(this.#guild.id, Base['~resolveId'](sticker), body, { reason });
    return new Sticker(this.client, { ...Base['~resolveData'](sticker), ...data });
  }

  /** Deletes a sticker. */
  async delete(sticker: Snowflake | PartialSticker, reason?: string) {
    await this.client.api.guilds //
      .deleteSticker(this.#guild.id, Base['~resolveId'](sticker), { reason });
  }
}
