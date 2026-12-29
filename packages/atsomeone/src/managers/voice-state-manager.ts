import type { APIVoiceState } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { Guild } from '#/structures/guild.js';
import type { User } from '#/structures/user.js';
import { VoiceState } from '#/structures/voice-state.js';
import { BaseManager } from './base-manager.js';

/** The voice states of a guild. */
export class VoiceStateManager extends BaseManager<VoiceState, VoiceState> {
  readonly #guild: Guild;

  constructor(guild: Guild) {
    super(guild.client, guild.client['~limits'].voiceStates);
    this.#guild = guild;
  }

  '~idOf'(data: APIVoiceState) {
    return data.user_id;
  }
  '~create'(data: VoiceState.Data) {
    return new VoiceState(this.client, data);
  }

  /** Fetch a user's voice state, which has no way to ask for all of them. */
  async fetch(user: User.Resolvable) {
    const id = Base['~resolveId'](user);
    const data = await this.client.api.voice.getUserVoiceState(this.#guild.id, id);
    return this['~add']({ ...data, guild_id: this.#guild.id });
  }

  /** Fetch the client's own voice state. */
  async fetchMe() {
    const data = await this.client.api.voice.getVoiceState(this.#guild.id);
    return this['~add']({ ...data, guild_id: this.#guild.id });
  }
}
