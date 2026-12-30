import {
  type APIExtendedInvite,
  type APIInvite,
  type RESTPostAPIChannelInviteJSONBody,
  type RESTPostAPIInviteTargetUsersBulkAddJSONBody,
  type RESTPostAPIInviteTargetUsersBulkDeleteJSONBody,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { ScheduledEvent } from './scheduled-event.js';
import type { User } from './user.js';

export namespace PartialInvite {
  /** What Discord sends of a partial invite. */
  export type Data = Pick<APIInvite, 'code'> & Partial<Invite.Data>;
}

/** An invite with only some of its data, which may be no more than its code. */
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

  /** Only on invites from the gateway, or from a guild or channel's list. */
  get uses() {
    return this['~data'].uses;
  }
  get maxUses() {
    return this['~data'].max_uses;
  }

  /** In seconds. */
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
    return inviter && this.client.users['~get'](inviter);
  }

  get targetUser() {
    const user = this['~data'].target_user;
    return user && this.client.users['~get'](user);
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

  /** Fetch the whole invite, with member counts. */
  async fetch(): Promise<Invite> {
    return this.client.fetchInvite(this.code);
  }

  /** Fetch the ids of the only users who can accept it, for an invite made for certain users. */
  async fetchTargetUserIds(): Promise<Snowflake[]> {
    // A CSV file, with a header and then an id on each line
    const file = await this.client.api.invites.getTargetUsers(this.code);
    const lines = new TextDecoder().decode(file).split(/\r?\n/);
    return lines.filter((line) => /^\d+$/.test(line));
  }

  /** Fetch how far Discord is with the users the invite was given, as many take it a while. */
  async fetchTargetUsersStatus() {
    return Payload.read(await this.client.api.invites.getTargetUsersJobStatus(this.code));
  }

  /** Let more users accept it, up to 1000 at a time. */
  async addTargetUsers(users: readonly User.Resolvable[]) {
    const body: RESTPostAPIInviteTargetUsersBulkAddJSONBody = {
      user_ids: users.map((user) => Base['~resolveId'](user)),
    };
    await this.client.rest.post(Routes.inviteTargetUsersBulkAdd(this.code), { body });
  }

  /** Stop users from accepting it, up to 1000 at a time. */
  async removeTargetUsers(users: readonly User.Resolvable[]) {
    const body: RESTPostAPIInviteTargetUsersBulkDeleteJSONBody = {
      user_ids: users.map((user) => Base['~resolveId'](user)),
    };
    await this.client.rest.post(Routes.inviteTargetUsersBulkDelete(this.code), { body });
  }

  /**
   * Delete the invite.
   *
   * @param reason Shown in the audit log
   */
  async delete(reason?: string) {
    await this.client.api.invites.delete(this.code, { reason });
  }
}

export namespace Invite {
  /**
   * What Discord sends of a whole invite.
   *
   * The ids are how the gateway gives the guild and channel.
   */
  export type Data = APIInvite &
    Partial<Omit<APIExtendedInvite, keyof APIInvite>> & {
      guild_id?: Snowflake;
      channel_id?: Snowflake;
    };

  /** What a new invite can be given. */
  export type Options = Payload.Body<RESTPostAPIChannelInviteJSONBody>;
}

/** A link that lets people join a guild or channel. */
export class Invite extends PartialInvite<Invite.Data> {
  get type() {
    return this['~data'].type;
  }

  /** Approximate, and only on a fetched invite. */
  get memberCount() {
    return this['~data'].approximate_member_count;
  }

  /** Approximate count of those online, only on a fetched invite. */
  get presenceCount() {
    return this['~data'].approximate_presence_count;
  }

  override async fetch() {
    const data = await this.client.api.invites.get(this.code, { with_counts: true });
    this['~patch'](data);
    return this;
  }
}
