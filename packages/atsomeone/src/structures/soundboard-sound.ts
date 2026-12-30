import type {
  APISoundboardSound,
  RESTPatchAPIGuildSoundboardSoundJSONBody,
  RESTPostAPIGuildSoundboardSoundJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';

export namespace PartialSoundboardSound {
  /** Minimum soundboard sound data, including the sound ID. */
  export type Data = Pick<APISoundboardSound, 'sound_id'> & Partial<APISoundboardSound>;
}

/** A soundboard sound with partial data. */
export class PartialSoundboardSound<
  Data extends PartialSoundboardSound.Data = PartialSoundboardSound.Data,
> extends Base<Data> {
  get id() {
    return this['~data'].sound_id;
  }
  override toString() {
    return this['~data'].name ?? this.id;
  }

  get url() {
    return this.client.rest.cdn.soundboardSound(this.id);
  }
  get name(): Data['name'] {
    return this['~data'].name;
  }
  get volume(): Data['volume'] {
    return this['~data'].volume;
  }

  get emoji() {
    const { emoji_id: id = null, emoji_name: name = null } = this['~data'];
    return id || name ? new PartialEmoji(this.client, { id, name }) : undefined;
  }

  /** Guild that owns the sound, or `undefined` for a standard sound. */
  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  override complete(): this is SoundboardSound {
    return this instanceof SoundboardSound;
  }

  /**
   * Fetches the full sound from its guild.
   *
   * @throws If the sound has no guild, as with standard sounds.
   */
  async fetch(): Promise<SoundboardSound> {
    return this['~requireGuild']().fetchSoundboardSound(this.id);
  }

  /**
   * Updates the sound.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new sound object. The original is unchanged.
   *
   * @throws If the sound has no guild, as with standard sounds.
   */
  async edit(options: SoundboardSound.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSoundboardSound(this['~requireGuild']().id, this.id, body, { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /**
   * Deletes the sound.
   *
   * @throws If the sound has no guild, as with standard sounds.
   */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteSoundboardSound(this['~requireGuild']().id, this.id, { reason });
  }

  '~requireGuild'() {
    if (!this.guild)
      throw new Error(`Soundboard sound ${this.id} must belong to a guild for this operation`);
    return this.guild;
  }
}

export namespace SoundboardSound {
  /** Soundboard sound or sound ID. */
  export type Resolvable = Snowflake | PartialSoundboardSound;

  /**
   * Options for creating a guild sound. The audio must be a data URI such as
   * `data:audio/ogg;base64,...`.
   */
  export type Options = Payload.Body<RESTPostAPIGuildSoundboardSoundJSONBody>;

  /** Changes to an existing soundboard sound. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildSoundboardSoundJSONBody>;
}

/** A soundboard sound with the full data supplied by Discord. */
export class SoundboardSound extends PartialSoundboardSound<APISoundboardSound> {
  /** Whether the sound is available. A guild can lose access if its boost level drops. */
  get available() {
    return this['~data'].available;
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~get'](user);
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getSoundboardSound(this['~requireGuild']().id, this.id);
    this['~patch'](data);
    return this;
  }
}
