import {
  type APIExtendedInvite,
  type APIInvite,
  type RESTPostAPIChannelInviteJSONBody,
  type RESTPostAPIInviteTargetUsersBulkAddJSONBody,
  type RESTPostAPIInviteTargetUsersBulkDeleteJSONBody,
  Routes,
  type Snowflake,
} from 'discord-api-types/v10';
import { InviteFlagsBitField } from '#/utils/bit-fields/invite-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialRole } from './role.js';
import { ScheduledEvent } from './scheduled-event.js';
import type { User } from './user.js';

export namespace PartialInvite {
  /** Partial invite payload from Discord. */
  export type Data = Pick<APIInvite, 'code'> & Partial<Invite.Data>;
}

/** A partial invite, possibly containing only its code. */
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

  /** Use count, available from the gateway or a guild's or channel's invite list. */
  get uses() {
    return this['~data'].uses;
  }
  get maxUses() {
    return this['~data'].max_uses;
  }

  /** Maximum invite age in seconds. */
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

  /** Whether a voice channel invite targets a stream or an application. */
  get targetType() {
    return this['~data'].target_type;
  }

  /** Application that a voice channel invite opens. */
  get targetApplication() {
    return Payload.read(this['~data'].target_application);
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

  /** Roles given to anyone who accepts the invite. */
  get roles() {
    const { guild } = this;
    if (!guild) return [];

    // Gateway events supply only the role IDs
    const { roles, role_ids = [] } = this['~data'];
    const data: PartialRole.Data[] = roles ?? role_ids.map((id) => ({ id }));
    return data.map(
      (role) => guild.roles.cache.get(role.id) ?? new PartialRole(this.client, role, guild),
    );
  }

  get scheduledEvent() {
    const event = this['~data'].guild_scheduled_event;
    return event && new ScheduledEvent(this.client, event);
  }

  override complete(): this is Invite {
    return this instanceof Invite;
  }

  /** Fetches the complete invite with member counts. */
  async fetch(options?: Invite.FetchOptions): Promise<Invite> {
    return this.client.fetchInvite(this.code, options);
  }

  /** Fetches the allowed user IDs for a targeted invite. */
  async fetchTargetUserIds(): Promise<Snowflake[]> {
    // The CSV contains a header followed by one user ID per line
    const file = await this.client.api.invites.getTargetUsers(this.code);
    const lines = new TextDecoder().decode(file).split(/\r?\n/);
    return lines.filter((line) => /^\d+$/.test(line));
  }

  /** Fetches Discord's processing status for the targeted invite's user list. */
  async fetchTargetUsersStatus() {
    return Payload.read(await this.client.api.invites.getTargetUsersJobStatus(this.code));
  }

  /**
   * Replaces the invite's allowed list. Discord processes long lists in the background, so check
   * `fetchTargetUsersStatus` for progress.
   */
  async setTargetUsers(users: readonly User.Resolvable[]) {
    // Discord takes a CSV here, with one user ID per line and no header
    const data = users.map((user) => Base['~resolveId'](user)).join('\n');
    await this.client.api.invites.updateTargetUsers(this.code, { name: 'users.csv', data });
  }

  /** Adds up to 1,000 users to the invite's allowed list. */
  async addTargetUsers(users: readonly User.Resolvable[]) {
    const body: RESTPostAPIInviteTargetUsersBulkAddJSONBody = {
      user_ids: users.map((user) => Base['~resolveId'](user)),
    };
    await this.client.rest.post(Routes.inviteTargetUsersBulkAdd(this.code), { body });
  }

  /** Removes up to 1,000 users from the invite's allowed list. */
  async removeTargetUsers(users: readonly User.Resolvable[]) {
    const body: RESTPostAPIInviteTargetUsersBulkDeleteJSONBody = {
      user_ids: users.map((user) => Base['~resolveId'](user)),
    };
    await this.client.rest.post(Routes.inviteTargetUsersBulkDelete(this.code), { body });
  }

  /**
   * Deletes the invite.
   *
   * @param reason Reason recorded in the audit log.
   */
  async delete(reason?: string) {
    await this.client.api.invites.delete(this.code, { reason });
  }
}

export namespace Invite {
  /** Discord invite payload. Gateway events identify the guild and channel by ID. */
  export type Data = APIInvite &
    Partial<Omit<APIExtendedInvite, keyof APIInvite>> & {
      guild_id?: Snowflake;
      channel_id?: Snowflake;
      role_ids?: Snowflake[];
    };

  /** Options for fetching an invite. */
  export interface FetchOptions {
    /** Include the scheduled event associated with this invite. */
    scheduledEvent?: ScheduledEvent.Resolvable;
    /** Include approximate member and presence counts. Defaults to true. */
    withCounts?: boolean;
  }

  /** Options for creating an invite. */
  export type Options = Payload.Body<RESTPostAPIChannelInviteJSONBody>;
}

/** An invitation to join a guild or channel. */
export class Invite extends PartialInvite<Invite.Data> {
  get type() {
    return this['~data'].type;
  }

  /** Invite flags, such as whether it admits guests to a voice channel only. */
  get flags() {
    return new InviteFlagsBitField(this['~data'].flags);
  }

  /** Approximate member count, available on fetched invites. */
  get memberCount() {
    return this['~data'].approximate_member_count;
  }

  /** Approximate online member count, available on fetched invites. */
  get presenceCount() {
    return this['~data'].approximate_presence_count;
  }

  override async fetch(options?: Invite.FetchOptions) {
    const invite = await super.fetch(options);
    // An event is only included when requested, even for the same invite code
    this['~patch']({
      guild_scheduled_event: undefined,
      approximate_member_count: undefined,
      approximate_presence_count: undefined,
      ...invite['~data'],
    });
    return this;
  }
}
