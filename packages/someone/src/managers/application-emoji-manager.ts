import { Collection } from '@discordjs/collection';
import type {
  RESTPatchAPIApplicationEmojiJSONBody,
  RESTPostAPIApplicationEmojiJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Application } from '#/structures/application.js';
import { Base } from '#/structures/base.js';
import { Emoji, type PartialEmoji } from '#/structures/emoji.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the application's emojis, which its bot can use in any guild. Never cached. */
export class ApplicationEmojiManager extends BaseManager {
  readonly #application: Application;

  constructor(application: Application) {
    super(application.client);
    this.#application = application;
  }

  /** Fetches an application emoji. */
  fetch(emoji: Snowflake | PartialEmoji): Promise<Emoji>;
  /** Fetches all application emojis. */
  fetch(): Promise<Collection<Snowflake, Emoji>>;
  async fetch(emoji?: Snowflake | PartialEmoji) {
    const { applications } = this.client.api;
    if (emoji !== undefined) {
      const data = await applications.getEmoji(this.#application.id, Base['~resolveId'](emoji));
      return new Emoji(this.client, data, this.#application);
    }

    const { items } = await applications.getEmojis(this.#application.id);
    return new Collection(
      items.map((data) => [data.id, new Emoji(this.client, data, this.#application)]),
    );
  }

  /** Creates an application emoji. */
  async create(options: Emoji.ApplicationOptions) {
    const body = Payload.write<RESTPostAPIApplicationEmojiJSONBody>(options);
    const data = await this.client.api.applications.createEmoji(this.#application.id, body);
    return new Emoji(this.client, data, this.#application);
  }

  /**
   * Renames an application emoji.
   *
   * @returns A new emoji object. Existing objects are unchanged.
   */
  async edit(emoji: Snowflake | PartialEmoji, options: Emoji.ApplicationEditOptions) {
    const body = Payload.write<RESTPatchAPIApplicationEmojiJSONBody>(options);
    const data = await this.client.api.applications //
      .editEmoji(this.#application.id, Base['~resolveId'](emoji), body);
    const known = Base['~resolveData'](emoji);
    return new Emoji(this.client, { ...known, ...data }, this.#application);
  }

  /** Deletes an application emoji. */
  async delete(emoji: Snowflake | PartialEmoji) {
    await this.client.api.applications //
      .deleteEmoji(this.#application.id, Base['~resolveId'](emoji));
  }
}
