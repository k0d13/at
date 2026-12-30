import type { PartialGuild } from '#/structures/guild.js';
import { Presence } from '#/structures/presence.js';
import { Cache } from '#/utils/cache.js';
import { BaseManager } from './base-manager.js';

/** Holds the presences of the guild's members. Discord only sends them through the gateway. */
export class PresenceManager extends BaseManager {
  readonly '~cache': Cache<Presence>;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this['~cache'] = new Cache({
      limit: this.client['~limits'].presences,
      idOf: (data) => data.user.id,
      create: (data) => new Presence(this.client, data),
    });
  }

  /**
   * Cached presences by user ID, without offline members. Empty unless a cache limit is configured.
   * At capacity, the cache evicts the entry least recently received from Discord.
   */
  get cache() {
    return this['~cache'].entries;
  }
}
