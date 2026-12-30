import type { APIGuildMember, APIRole, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import { Guild, PartialGuild } from '#/structures/guild.js';
import type { VoiceState } from '#/structures/voice-state.js';
import { BaseManager } from './base-manager.js';

export namespace GuildManager {
  /** Everything cached of one guild, as Discord sent it. */
  export interface Saved {
    /** Undefined if only its channels are cached */
    guild: Guild.Data | undefined;
    roles: APIRole[];
    members: APIGuildMember[];
    voiceStates: VoiceState.Data[];
    channels: Channel.Data[];
  }
}

/** The guilds the client can reach. */
export class GuildManager extends BaseManager<Guild, PartialGuild> {
  constructor(client: Client) {
    super(client, client['~limits'].guilds);
  }

  '~idOf'(data: Guild.Data) {
    return data.id;
  }
  '~create'(data: Guild.Data) {
    return new Guild(this.client, data);
  }

  // Channels and messages are kept on the client, so do not go with their guild by themselves
  override '~remove'(id: string) {
    for (const channelId of this.client.channels['~idsIn'](id))
      this.client.channels['~remove'](channelId);
    for (const message of this.client.messages.cache.values())
      if (message.guildId === id) this.client.messages['~remove'](message.id);
    return super['~remove'](id);
  }

  // Those with anything cached, even if that is only channels
  '~knownIds'() {
    return new Set([...this.cache.keys(), ...this.client.channels['~guildIds']()]);
  }

  // Copied, so that it stays as it was at this moment while it is written somewhere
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

  // The cached one, or else a partial of what is known
  '~get'(data: PartialGuild.Data): Guild | PartialGuild {
    return this.cache.get(data.id) ?? new PartialGuild(this.client, data);
  }

  /** Get a guild from the cache, or fetch it. */
  async fetch(resolvable: Guild.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](resolvable);
    const cached = force ? undefined : this.cache.get(id);
    return cached ?? this['~add'](await this.client.api.guilds.get(id));
  }

  /**
   * Fetch what anyone can see of a guild, with member counts.
   *
   * The client does not have to be in the guild if it can be found in Discovery.
   */
  async fetchPreview(resolvable: Guild.Resolvable) {
    const data = await this.client.api.guilds.getPreview(Base['~resolveId'](resolvable));
    return new PartialGuild(this.client, data);
  }
}
