import type { APIUser, RESTPatchAPICurrentUserJSONBody } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { Payload } from '#/utils/payload.js';
import { PartialUser, User } from './user.js';

/** Bot account with only its ID available. */
export class PartialClientUser<
  Data extends PartialUser.Data = PartialUser.Data,
> extends PartialUser<Data> {
  override complete(): this is ClientUser {
    return this instanceof ClientUser;
  }

  /** Fetches the complete bot profile and updates `client.user`. */
  override async fetch(): Promise<ClientUser> {
    return this.client[' setUser'](await this.client.api.users.getCurrent());
  }

  /**
   * Updates the bot profile. Supply images as their contents or data URIs.
   *
   * @returns A new user object. The original is unchanged.
   */
  async edit(options: ClientUser.EditOptions): Promise<ClientUser> {
    const body = Payload.write<RESTPatchAPICurrentUserJSONBody>(options);
    return new ClientUser(this.client, await this.client.api.users.edit(body));
  }
}

export namespace ClientUser {
  /** Editable bot profile properties. */
  export type EditOptions = Payload.Body<RESTPatchAPICurrentUserJSONBody, 'avatar' | 'banner'>;
}

/** Bot account kept current by the gateway. */
export class ClientUser extends Mixin(PartialClientUser, User)<APIUser> {
  override async fetch() {
    this.client[' setUser'](await this.client.api.users.getCurrent());
    return this;
  }
}
