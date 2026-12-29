import type { APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { PartialUser, User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

export class UserManager extends BaseManager<User, PartialUser> {
  constructor(client: Client) {
    super(client, client['~limits'].users);
  }

  protected '~idOf'(data: APIUser) {
    return data.id;
  }
  protected '~create'(data: APIUser) {
    return new User(this.client, data);
  }

  // The cached one, or else a partial of what is known
  '~get'(data: PartialUser.Data): User | PartialUser {
    return this.cache.get(data.id) ?? new PartialUser(this.client, data);
  }

  async fetch(resolvable: User.Resolvable) {
    return this['~add'](await this.client.api.users.get(this.resolveId(resolvable)));
  }
}
