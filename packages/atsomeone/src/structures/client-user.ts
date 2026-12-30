import type { APIUser, RESTPatchAPICurrentUserJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { PartialUser, User } from './user.js';

/** The client's own user, before more than their id is known. */
export class PartialClientUser<
  Data extends PartialUser.Data = PartialUser.Data,
> extends PartialUser<Data> {
  override complete(): this is ClientUser {
    return this instanceof ClientUser;
  }

  /** Fetch the whole user, which `client.user` is from then on. */
  override async fetch(): Promise<ClientUser> {
    return this.client['~setUser'](await this.client.api.users.getCurrent());
  }

  /**
   * Change the user. Images are data URIs, such as `data:image/png;base64,...`.
   *
   * @returns The whole user, which `client.user` is from then on
   */
  async edit(options: ClientUser.EditOptions): Promise<ClientUser> {
    const body = Payload.write<RESTPatchAPICurrentUserJSONBody>(options);
    return this.client['~setUser'](await this.client.api.users.edit(body));
  }
}

export namespace ClientUser {
  /** What to change about the client's own user. */
  export type EditOptions = Payload.Body<RESTPatchAPICurrentUserJSONBody>;
}

/** The client's own user, which the gateway keeps up to date. */
export class ClientUser extends Mixin(PartialClientUser, User)<APIUser> {
  override async fetch() {
    this.client['~setUser'](await this.client.api.users.getCurrent());
    return this;
  }
}
