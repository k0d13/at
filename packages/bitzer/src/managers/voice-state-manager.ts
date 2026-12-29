import type { APIVoiceState } from 'discord-api-types/v10';
import type { Guild } from '#/structures/guild.js';
import type { User } from '#/structures/user.js';
import { VoiceState } from '#/structures/voice-state.js';
import { BaseManager } from './base-manager.js';

export class VoiceStateManager extends BaseManager<VoiceState, VoiceState> {
  readonly '~guild': Guild;

  constructor(guild: Guild) {
    super(guild.client, guild.client['~limits'].voiceStates);
    this['~guild'] = guild;
  }

  protected '~idOf'(data: APIVoiceState) {
    return data.user_id;
  }
  protected '~create'(data: VoiceState.Data) {
    return new VoiceState(this.client, data);
  }

  // Discord has no way to ask for all of them
  async fetch(user: User.Resolvable) {
    const id = this.client.users.resolveId(user);
    const data = await this.client.api.voice.getUserVoiceState(this['~guild'].id, id);
    return this['~add']({ ...data, guild_id: this['~guild'].id });
  }
}
