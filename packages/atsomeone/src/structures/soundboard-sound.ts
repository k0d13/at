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
  /** The least that is known of a sound: its id. */
  export type Data = Pick<APISoundboardSound, 'sound_id'> & Partial<APISoundboardSound>;
}

/** A soundboard sound that Discord may have sent only some of. */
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

  /** Undefined for a standard sound, one of those everyone has. */
  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  override complete(): this is SoundboardSound {
    return this instanceof SoundboardSound;
  }

  /**
   * Fetch the whole sound from its guild.
   *
   * @throws If it has no guild, as a standard sound does not
   */
  async fetch(): Promise<SoundboardSound> {
    return this['~requireGuild']().fetchSoundboardSound(this.id);
  }

  /**
   * Change the sound.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   * @throws If it has no guild, as a standard sound does not
   */
  async edit(options: SoundboardSound.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSoundboardSound(this['~requireGuild']().id, this.id, body, { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /**
   * Delete the sound.
   *
   * @throws If it has no guild, as a standard sound does not
   */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteSoundboardSound(this['~requireGuild']().id, this.id, { reason });
  }

  '~requireGuild'() {
    if (!this.guild) throw new Error('A standard sound has no guild, so cannot be changed');
    return this.guild;
  }
}

export namespace SoundboardSound {
  /** A sound, or its id. */
  export type Resolvable = Snowflake | PartialSoundboardSound;

  /** A new guild sound. The sound is a data URI, such as `data:audio/ogg;base64,...` */
  export type Options = Payload.Body<RESTPostAPIGuildSoundboardSoundJSONBody>;

  /** What to change on a sound. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildSoundboardSoundJSONBody>;
}

/** A soundboard sound with everything Discord sends. */
export class SoundboardSound extends PartialSoundboardSound<APISoundboardSound> {
  /** False while it cannot be used, such as when the guild has lost boosts. */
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
