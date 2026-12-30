import type { APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from '#/structures/base.js';
import { PartialUser, User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

/** The users the client can reach. */
export class UserManager extends BaseManager<User, PartialUser> {
  constructor(client: Client) {
    super(client, client['~limits'].users);
  }

  '~idOf'(data: APIUser) {
    return data.id;
  }
  '~create'(data: APIUser) {
    return new User(this.client, data);
  }

  // The cached one, or else a partial of what is known
  '~get'(data: PartialUser.Data): User | PartialUser {
    return this.cache.get(data.id) ?? new PartialUser(this.client, data);
  }

  /**
   * Get a user from the cache, or fetch them.
   *
   * Discord only sends banners and accent colours with ones you fetch, so use `force` for those.
   */
  async fetch(resolvable: User.Resolvable, { force }: BaseManager.FetchOptions = {}) {
    const id = Base['~resolveId'](resolvable);
    const cached = force ? undefined : this.cache.get(id);
    return cached ?? this['~add'](await this.client.api.users.get(id));
  }
}
