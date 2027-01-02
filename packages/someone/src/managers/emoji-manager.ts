import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type {
  RESTPatchAPIGuildEmojiJSONBody,
  RESTPostAPIGuildEmojiJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { Emoji, type PartialEmoji } from '#/structures/emoji.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's emojis. */
export class EmojiManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Emojis from the latest guild data. Empty if Discord omitted them. */
  get cache(): ReadonlyCollection<Snowflake, Emoji> {
    const emojis = (this.#guild[' data'].emojis ?? []) as Emoji.Data[];
    return new Collection(
      emojis.map((data) => [data.id, new Emoji(this.client, data, this.#guild)]),
    );
  }

  /** Returns an emoji from the cached guild or fetches it from Discord. */
  fetch(emoji: Snowflake | PartialEmoji, options?: BaseManager.FetchOptions): Promise<Emoji>;
  /** Fetches all guild emojis. */
  fetch(): Promise<Collection<Snowflake, Emoji>>;
  async fetch(emoji?: Snowflake | PartialEmoji, { force }: BaseManager.FetchOptions = {}) {
    const { guilds } = this.client.api;
    if (emoji !== undefined) {
      const id = Base[' resolveId'](emoji);
      const cached = !force && this.#guild[' isCached']() ? this.cache.get(id) : undefined;
      if (cached) return cached;

      const data = await guilds.getEmoji(this.#guild.id, id);
      return new Emoji(this.client, data as Emoji.Data, this.#guild);
    }

    const emojis = (await guilds.getEmojis(this.#guild.id)) as Emoji.Data[];
    return new Collection(
      emojis.map((data) => [data.id, new Emoji(this.client, data, this.#guild)]),
    );
  }

  /**
   * Creates a custom emoji.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: Emoji.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildEmojiJSONBody>(options);
    const data = await this.client.api.guilds.createEmoji(this.#guild.id, body, { reason });
    return new Emoji(this.client, data as Emoji.Data, this.#guild);
  }

  /**
   * Updates an emoji.
   *
   * @returns A new emoji object. Existing objects are unchanged.
   */
  async edit(emoji: Snowflake | PartialEmoji, options: Emoji.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildEmojiJSONBody>(options);
    const data = await this.client.api.guilds //
      .editEmoji(this.#guild.id, Base[' resolveId'](emoji), body, { reason });
    return new Emoji(
      this.client,
      { ...Base[' resolveData'](emoji), ...(data as Emoji.Data) },
      this.#guild,
    );
  }

  /** Deletes an emoji. */
  async delete(emoji: Snowflake | PartialEmoji, reason?: string) {
    await this.client.api.guilds //
      .deleteEmoji(this.#guild.id, Base[' resolveId'](emoji), { reason });
  }
}
