import { Collection } from '@discordjs/collection';
import type {
  RESTPatchAPIGuildSoundboardSoundJSONBody,
  RESTPostAPIGuildSoundboardSoundJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { PartialGuild } from '#/structures/guild.js';
import { SoundboardSound } from '#/structures/soundboard-sound.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's soundboard sounds. Sounds are never cached. */
export class SoundboardSoundManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Fetches a soundboard sound. */
  fetch(sound: SoundboardSound.Resolvable): Promise<SoundboardSound>;
  /** Fetches all guild soundboard sounds. */
  fetch(): Promise<Collection<Snowflake, SoundboardSound>>;
  async fetch(sound?: SoundboardSound.Resolvable) {
    const { guilds } = this.client.api;
    if (sound !== undefined) {
      const data = await guilds.getSoundboardSound(this.#guild.id, Base[' resolveId'](sound));
      return new SoundboardSound(this.client, data);
    }

    const { items } = await guilds.getSoundboardSounds(this.#guild.id);
    return new Collection(
      items.map((data) => [data.sound_id, new SoundboardSound(this.client, data)]),
    );
  }

  /**
   * Creates a soundboard sound.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: SoundboardSound.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds //
      .createSoundboardSound(this.#guild.id, body, { reason });
    return new SoundboardSound(this.client, data);
  }

  /**
   * Updates a soundboard sound.
   *
   * @returns A new sound object. Existing objects are unchanged.
   */
  async edit(
    sound: SoundboardSound.Resolvable,
    options: SoundboardSound.EditOptions,
    reason?: string,
  ) {
    const body = Payload.write<RESTPatchAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSoundboardSound(this.#guild.id, Base[' resolveId'](sound), body, { reason });
    return new SoundboardSound(this.client, { ...Base[' resolveData'](sound), ...data });
  }

  /** Deletes a soundboard sound. */
  async delete(sound: SoundboardSound.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .deleteSoundboardSound(this.#guild.id, Base[' resolveId'](sound), { reason });
  }
}
