import { PresenceUpdateStatus } from 'discord-api-types/v10';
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

  // Offline members leave the cache, so it holds only those who are online
  '~update'(data: Presence.Data): [now: Presence, old?: Presence] {
    if (data.status !== PresenceUpdateStatus.Offline) return this['~cache'].update(data);

    const left = this['~cache'].remove(data.user.id);
    const old = left?.['~copy']();

    return [left?.['~patch'](data) ?? new Presence(this.client, data), old];
  }
}
