import type {
  APIExtendedInvite,
  APIInvite,
  RESTPostAPIChannelInviteJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { ScheduledEvent } from './scheduled-event.js';

export namespace PartialInvite {
  export type Data = Pick<APIInvite, 'code'> & Partial<Invite.Data>;
}

export class PartialInvite<
  Data extends PartialInvite.Data = PartialInvite.Data,
> extends Base<Data> {
  get id() {
    return this.code;
  }
  override toString() {
    return this.url;
  }

  get code() {
    return this['~data'].code;
  }
  get url() {
    return `https://discord.gg/${this.code}`;
  }

  // Only on invites from the gateway, or from a guild or channel's list
  get uses() {
    return this['~data'].uses;
  }
  get maxUses() {
    return this['~data'].max_uses;
  }
  get maxAge() {
    return this['~data'].max_age;
  }
  get temporary() {
    return this['~data'].temporary;
  }

  get createdAt() {
    const created = this['~data'].created_at;
    return created ? new Date(created) : undefined;
  }

  get expiresAt() {
    const expires = this['~data'].expires_at;
    return expires ? new Date(expires) : undefined;
  }

  get inviter() {
    const { inviter } = this['~data'];
    return inviter && this.client.users['~add'](inviter);
  }

  get targetUser() {
    const user = this['~data'].target_user;
    return user && this.client.users['~add'](user);
  }

  get guild() {
    const id = this['~data'].guild?.id ?? this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ ...this['~data'].guild, id });
  }

  get channel() {
    const { channel } = this['~data'];
    const id = channel?.id ?? this['~data'].channel_id;
    if (!id) return undefined;

    const { type, name } = channel ?? {};
    return this.client.channels['~get']({ id, type, name, guild_id: this.guild?.id });
  }

  get scheduledEvent() {
    const event = this['~data'].guild_scheduled_event;
    return event && new ScheduledEvent(this.client, event);
  }

  override complete(): this is Invite {
    return this instanceof Invite;
  }

  async fetch(): Promise<Invite> {
    return this.client.fetchInvite(this.code);
  }

  async delete(reason?: string) {
    await this.client.api.invites.delete(this.code, { reason });
  }
}

export namespace Invite {
  // The ids are how the gateway gives the guild and channel
  export type Data = APIInvite &
    Partial<Omit<APIExtendedInvite, keyof APIInvite>> & {
      guild_id?: Snowflake;
      channel_id?: Snowflake;
    };
  export type Options = Payload.Body<RESTPostAPIChannelInviteJSONBody>;
}

export class Invite extends PartialInvite<Invite.Data> {
  get type() {
    return this['~data'].type;
  }
  get memberCount() {
    return this['~data'].approximate_member_count;
  }
  get presenceCount() {
    return this['~data'].approximate_presence_count;
  }

  override async fetch() {
    const data = await this.client.api.invites.get(this.code, { with_counts: true });
    this['~patch'](data);
    return this;
  }
}
