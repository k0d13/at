import type { GatewayPresenceUpdate } from 'discord-api-types/v10';
import { Activity } from './activity.js';
import { Base } from './base.js';
import { PartialGuildMember } from './guild-member.js';

export namespace Presence {
  /** Discord presence payload with a guild ID. */
  export type Data = GatewayPresenceUpdate;
}

/** A member's online status and activities. */
export class Presence extends Base<Presence.Data> {
  /** ID of the user. */
  get id() {
    return this[' data'].user.id;
  }

  get guild() {
    const id = this[' data'].guild_id;
    return this.client.guilds[' get']({ id });
  }

  /** User the presence belongs to. Partial unless cached, often with only the ID. */
  get user() {
    return this.client.users[' get'](this[' data'].user);
  }

  get member() {
    const { guild, id } = this;
    const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
    return cached ?? new PartialGuildMember(this.client, { user: this[' data'].user }, guild);
  }

  /** Overall status. Invisible users appear offline. */
  get status() {
    return this[' data'].status;
  }

  /** Status on each kind of device. A device is `undefined` if the user is offline on it. */
  get clientStatus() {
    const { desktop, mobile, web, vr } = this[' data'].client_status ?? {};
    return { desktop, mobile, web, vr };
  }

  get activities() {
    return (this[' data'].activities ?? []).map((data) => new Activity(this.client, data));
  }
}
