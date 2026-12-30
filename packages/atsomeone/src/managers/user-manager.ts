import type { APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import type { DMChannel } from '#/structures/channels/dm-channel.js';
import type { Message } from '#/structures/message.js';
import { PartialUser, User } from '#/structures/user.js';
import { Cache } from '#/utils/cache.js';
import { BaseManager } from './base-manager.js';

/** Users accessible to the client. */
export class UserManager extends BaseManager {
  readonly '~cache': Cache<User>;

  constructor(client: Client) {
    super(client);
    this['~cache'] = new Cache({
      limit: this.client['~limits'].users,
      idOf: (data) => data.id,
      create: (data) => new User(client, data),
    });
  }

  /**
   * Cached users. Empty unless a cache limit is configured. At capacity, the cache evicts the
   * entry least recently received from Discord.
   */
  get cache() {
    return this['~cache'].entries;
  }

  // Prefer the cached user. The fallback data may be stale, so leave it out of the cache
  '~get'(data: APIUser): User;
  '~get'(data: PartialUser.Data): User | PartialUser;
  '~get'(data: APIUser | PartialUser.Data) {
    const cached = this.cache.get(data.id);
    if (cached) return cached;
    return data.username === undefined
      ? new PartialUser(this.client, data)
      : new User(this.client, data as APIUser);
  }

  /**
   * Returns a cached user or fetches one from Discord. Use `force` for banners and accent colours,
   * which may be absent from cached users.
   */
  async fetch(resolvable: User.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](resolvable);
    const cached = force ? undefined : this.cache.get(id);
    return cached ?? this['~cache'].add(await this.client.api.users.get(id));
  }

  /** Returns the direct message channel with a user, creating it if necessary. */
  async createDM(user: User.Resolvable) {
    const data = await this.client.api.users.createDM(Base['~resolveId'](user));
    return this.client.channels['~cache'].add(data) as DMChannel;
  }

  /** Sends a user a direct message. */
  async send(user: User.Resolvable, options: Message.Options) {
    const channel = await this.createDM(user);
    return channel.send(options);
  }
}
