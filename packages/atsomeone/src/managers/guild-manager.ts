import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import { Guild, PartialGuild } from '#/structures/guild.js';
import { BaseManager } from './base-manager.js';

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

  // The cached one, or else a partial of what is known
  '~get'(data: PartialGuild.Data): Guild | PartialGuild {
    return this.cache.get(data.id) ?? new PartialGuild(this.client, data);
  }

  /** Fetch a guild. */
  async fetch(resolvable: Guild.Resolvable) {
    return this['~add'](await this.client.api.guilds.get(Base['~resolveId'](resolvable)));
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
