import type { APIVoiceState } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { Guild } from '#/structures/guild.js';
import type { User } from '#/structures/user.js';
import { VoiceState } from '#/structures/voice-state.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's voice states. */
export class VoiceStateManager extends BaseManager<VoiceState> {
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

  /**
   * Returns a user's cached voice state or fetches it from Discord. Discord only supports fetching
   * individual voice states.
   */
  async fetch(user: User.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](user);
    const cached = force ? undefined : this.cache.get(id);
    if (cached) return cached;

    const data = await this.client.api.voice.getUserVoiceState(this.#guild.id, id);
    return this['~add']({ ...data, guild_id: this.#guild.id });
  }

  /** Returns the bot's cached voice state or fetches it from Discord. */
  async fetchMe({ force }: BaseManager.FetchOptions = {}) {
    const cached = force ? undefined : this.cache.get(this.client.user.id);
    if (cached) return cached;

    const data = await this.client.api.voice.getVoiceState(this.#guild.id);
    return this['~add']({ ...data, guild_id: this.#guild.id });
  }
}
