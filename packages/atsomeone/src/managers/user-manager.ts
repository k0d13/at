import type { APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import { PartialUser, User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

/** Users accessible to the client. */
export class UserManager extends BaseManager<User> {
  constructor(client: Client) {
    super(client, client['~limits'].users);
  }

  '~idOf'(data: APIUser) {
    return data.id;
  }
  '~create'(data: APIUser) {
    return new User(this.client, data);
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
    return cached ?? this['~add'](await this.client.api.users.get(id));
  }
}
