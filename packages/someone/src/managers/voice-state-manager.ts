import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import type { PartialGuild } from '#/structures/guild.js';
import type { User } from '#/structures/user.js';
import { VoiceState } from '#/structures/voice-state.js';
import { Cache } from '#/utils/cache.js';
import { BaseManager } from './base-manager.js';

export namespace VoiceStateManager {
  /** Changes to the bot's voice state in a stage channel. */
  export interface EditMeOptions {
    /** Stage channel the bot has joined. */
    channel?: Channel.Resolvable;
    /** Whether the bot is in the audience. */
    suppressed?: boolean;
    /** Time of the request to speak. Pass `null` to withdraw the request. */
    requestToSpeakAt?: Date | null;
  }
}

/** Manages the guild's voice states. */
export class VoiceStateManager extends BaseManager {
  readonly #guild: PartialGuild;
  readonly ' cache': Cache<VoiceState>;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
    this[' cache'] = new Cache({
      limit: this.client[' limits'].voiceStates,
      idOf: (data) => data.user_id,
      create: (data) => new VoiceState(this.client, data),
    });
  }

  /**
   * Cached voice states. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this[' cache'].entries;
  }

  /**
   * Returns a user's cached voice state or fetches it from Discord. Discord only supports fetching
   * individual voice states.
   */
  async fetch(user: User.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base[' resolveId'](user);
    const cached = force ? undefined : this.cache.get(id);
    if (cached) return cached;

    const data = await this.client.api.voice.getUserVoiceState(this.#guild.id, id);
    return this[' cache'].add({ ...data, guild_id: this.#guild.id });
  }

  /** Returns the bot's cached voice state or fetches it from Discord. */
  async fetchMe({ force }: BaseManager.FetchOptions = {}) {
    const cached = force ? undefined : this.cache.get(this.client.user.id);
    if (cached) return cached;

    const data = await this.client.api.voice.getVoiceState(this.#guild.id);
    return this[' cache'].add({ ...data, guild_id: this.#guild.id });
  }

  /** Updates the bot's voice state in a stage channel. */
  async editMe({ channel, suppressed, requestToSpeakAt }: VoiceStateManager.EditMeOptions) {
    await this.client.api.voice.editVoiceState(this.#guild.id, {
      channel_id: channel && Base[' resolveId'](channel),
      suppress: suppressed,
      request_to_speak_timestamp: requestToSpeakAt && requestToSpeakAt.toISOString(),
    });
  }
}
