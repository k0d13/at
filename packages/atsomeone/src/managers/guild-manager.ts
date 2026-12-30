import type { APIGuildMember, APIRole, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import { Guild, PartialGuild } from '#/structures/guild.js';
import type { VoiceState } from '#/structures/voice-state.js';
import { BaseManager } from './base-manager.js';

export namespace GuildManager {
  /** Raw Discord data cached for one guild. */
  export interface Saved {
    /** Guild data, or `undefined` when only the guild's channels are cached. */
    guild: Guild.Data | undefined;
    roles: APIRole[];
    members: APIGuildMember[];
    voiceStates: VoiceState.Data[];
    channels: Channel.Data[];
  }
}

/** Guilds accessible to the client. */
export class GuildManager extends BaseManager<Guild> {
  constructor(client: Client) {
    super(client, client['~limits'].guilds);
  }

  '~idOf'(data: Guild.Data) {
    return data.id;
  }
  '~create'(data: Guild.Data) {
    return new Guild(this.client, data);
  }

  // Clear channels and messages explicitly because the client caches them separately
  override '~remove'(id: string) {
    for (const channelId of this.client.channels['~idsIn'](id))
      this.client.channels['~remove'](channelId);
    for (const message of this.client.messages.cache.values())
      if (message.guildId === id) this.client.messages['~remove'](message.id);
    return super['~remove'](id);
  }

  // Include guilds represented only by cached channels
  '~knownIds'() {
    return new Set([...this.cache.keys(), ...this.client.channels['~guildIds']()]);
  }

  // Copy the snapshot so later cache updates cannot affect an in-progress save
  '~save'(id: Snowflake): GuildManager.Saved {
    const { channels } = this.client;
    const guild = this.cache.get(id);

    return {
      guild: guild && { ...guild['~data'] },
      roles: guild?.roles.cache.map((role) => ({ ...role['~data'] })) ?? [],
      members: guild?.members.cache.map((member) => ({ ...member['~data'] })) ?? [],
      voiceStates: guild?.voiceStates.cache.map((state) => ({ ...state['~data'] })) ?? [],
      channels: [...channels['~idsIn'](id)].map((channelId) => {
        return { ...channels.cache.get(channelId)!['~data'] } as Channel.Data;
      }),
    };
  }

  '~load'({ guild: data, roles, members, voiceStates, channels }: GuildManager.Saved) {
    const guild = data && this['~add'](data);
    guild?.roles['~replace'](roles);
    guild?.members['~replace'](members);
    guild?.voiceStates['~replace'](voiceStates);
    for (const channel of channels) this.client.channels['~add'](channel);
  }

  // Prefer the cached guild and fall back to a partial guild
  '~get'(data: PartialGuild.Data): Guild | PartialGuild {
    return this.cache.get(data.id) ?? new PartialGuild(this.client, data);
  }

  /** Returns a cached guild or fetches it from Discord. */
  async fetch(resolvable: Guild.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](resolvable);
    const cached = force ? undefined : this.cache.get(id);
    return cached ?? this['~add'](await this.client.api.guilds.get(id));
  }

  /**
   * Fetches a public guild preview with member counts. Available for guilds the bot belongs to and
   * guilds listed in Discovery.
   */
  async fetchPreview(resolvable: Guild.Resolvable) {
    const data = await this.client.api.guilds.getPreview(Base['~resolveId'](resolvable));
    return new PartialGuild(this.client, data);
  }
}
