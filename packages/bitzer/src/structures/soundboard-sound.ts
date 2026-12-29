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
  export type Data = Pick<APISoundboardSound, 'sound_id'> & Partial<APISoundboardSound>;
}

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

  // Only one of the sounds everyone has comes without
  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  override complete(): this is SoundboardSound {
    return this instanceof SoundboardSound;
  }

  async fetch(): Promise<SoundboardSound> {
    return this['~requireGuild']().fetchSoundboardSound(this.id);
  }

  async edit(options: SoundboardSound.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds //
      .editSoundboardSound(this['~requireGuild']().id, this.id, body, { reason });
    this['~patch'](data as Partial<Data>);
    return this;
  }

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
  export type Resolvable = Snowflake | PartialSoundboardSound;
  // The sound is a data URI, such as data:audio/ogg;base64,...
  export type Options = Payload.Body<RESTPostAPIGuildSoundboardSoundJSONBody>;
  export type EditOptions = Payload.Body<RESTPatchAPIGuildSoundboardSoundJSONBody>;
}

export class SoundboardSound extends PartialSoundboardSound<APISoundboardSound> {
  // Not while the guild has fewer boosts than it needs
  get available() {
    return this['~data'].available;
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~add'](user);
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getSoundboardSound(this['~requireGuild']().id, this.id);
    this['~patch'](data);
    return this;
  }
}
