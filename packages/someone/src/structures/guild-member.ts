import type { ReadonlyCollection } from '@discordjs/collection';
import type { ImageURLOptions } from '@discordjs/rest';
import {
  type APIGuildMember,
  PermissionFlagsBits,
  type RESTPatchAPIGuildMemberJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { WrongGuildError } from '#/errors/wrong-guild-error.js';
import { GuildMemberRoleManager } from '#/managers/guild-member-role-manager.js';
import { GuildMemberFlagsBitField } from '#/utils/bit-fields/guild-member-flags-bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Payload } from '#/utils/payload.js';
import type { Ban } from './ban.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import type { Guild, PartialGuild } from './guild.js';
import type { Presence } from './presence.js';
import type { PartialRole, Role } from './role.js';
import { PartialUser, User } from './user.js';
import type { VoiceState } from './voice-state.js';

export namespace PartialGuildMember {
  /** Partial member payload with the user ID included, even when Discord provides it separately. */
  export type Data = Partial<Omit<APIGuildMember, 'user'>> & { user: PartialUser.Data };
}

/** Guild membership with incomplete profile or role data. */
export class PartialGuildMember<
  Data extends PartialGuildMember.Data = PartialGuildMember.Data,
> extends Base<Data> {
  readonly guild: PartialGuild;
  readonly user: PartialUser;

  constructor(client: Client, data: Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
    this.user = client.users.cache.get(data.user.id) ?? new PartialUser(client, data.user);
  }

  get roles(): GuildMemberRoleManager {
    return this['~keep']('roles', new GuildMemberRoleManager(this));
  }

  get id() {
    return this.user.id;
  }
  override toString() {
    return this.user.toString();
  }

  get nickname(): Data['nick'] {
    return this['~data'].nick;
  }
  get displayName(): string | undefined {
    return this.nickname ?? this.user.displayName;
  }
  get avatar(): Data['avatar'] {
    return this['~data'].avatar;
  }

  /** Returns the member's guild-specific avatar URL, if available. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash
      ? this.client.rest.cdn.guildMemberAvatar(this.guild.id, this.id, hash, options)
      : undefined;
  }

  /** Returns the displayed avatar URL, falling back to the user's account avatar. */
  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    return this.avatarUrl(options) ?? this.user.displayAvatarUrl(options);
  }
  get banner(): Data['banner'] {
    return this['~data'].banner;
  }

  /** Returns the member's guild-specific banner URL, if available. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash
      ? this.client.rest.cdn.guildMemberBanner(this.guild.id, this.id, hash, options)
      : undefined;
  }

  get avatarDecoration(): Payload.Read<Data['avatar_decoration_data']> {
    return Payload.read<Data['avatar_decoration_data']>(this['~data'].avatar_decoration_data);
  }

  /** Returns the member's guild-specific avatar decoration URL, if available. */
  avatarDecorationUrl() {
    const asset = this['~data'].avatar_decoration_data?.asset;
    return asset ? this.client.rest.cdn.avatarDecoration(asset) : undefined;
  }

  /** Collectibles the member displays in this guild, such as a nameplate. */
  get collectibles(): Payload.Read<Data['collectibles']> {
    return Payload.read<Data['collectibles']>(this['~data'].collectibles);
  }

  /** Cached presence, or `undefined` if the member is offline or presences are not cached. */
  get presence(): Presence | undefined {
    return this.guild.presences.cache.get(this.id);
  }

  /** Cached voice state, or `undefined` if the member is not in voice or voice states are not cached. */
  get voice(): VoiceState | undefined {
    return this.guild.voiceStates.cache.get(this.id);
  }

  /** Whether the guild has muted the member in voice channels. */
  get serverMuted(): Data['mute'] {
    return this['~data'].mute;
  }

  /** Whether the guild has deafened the member in voice channels. */
  get serverDeafened(): Data['deaf'] {
    return this['~data'].deaf;
  }

  /** End time of the current timeout, or `undefined` if the member is free to participate. */
  get timedOutUntil() {
    const until = this['~data'].communication_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  get roleIds(): Data['roles'] {
    return this['~data'].roles;
  }

  /**
   * Guild-wide permissions, or `undefined` if the guild or the member's roles are not known without a
   * request. `fetchPermissions` always has an answer.
   */
  get permissions(): PermissionsBitField | undefined {
    const { guild, roleIds, timedOutUntil } = this;
    if (!roleIds || !guild.complete()) return undefined;
    if (guild.ownerId === this.id) return PermissionsBitField['~all'];

    const ids = [guild.id, ...roleIds];
    const roles = guild['~knownRoles'];
    if (!ids.every((id) => roles.has(id))) return undefined;
    return this['~calculate'](ids, roles, timedOutUntil);
  }

  /** When the user joined the guild, if known. */
  get joinedAt() {
    const joined = this['~data'].joined_at;
    return joined ? new Date(joined) : undefined;
  }

  get boostingSince() {
    const since = this['~data'].premium_since;
    return since ? new Date(since) : undefined;
  }

  /** Whether the member still needs to pass the guild's membership screening. */
  get pending(): Data['pending'] {
    return this['~data'].pending;
  }

  override complete(): this is GuildMember {
    return this instanceof GuildMember;
  }

  /** Fetches the complete member. */
  async fetch(): Promise<GuildMember> {
    return this.guild.members.fetch(this, { force: true });
  }

  /**
   * Fetches the member's guild-wide permissions, requesting only missing data. `permissionsIn` also
   * applies channel overrides.
   */
  async fetchPermissions() {
    const { guild, roleIds, timedOutUntil } = await this['~withRoles']();
    if (guild.ownerId === this.id) return PermissionsBitField['~all'];

    const ids = [guild.id, ...roleIds];
    return this['~calculate'](ids, await guild['~fetchRoles'](ids), timedOutUntil);
  }

  /**
   * Calculates effective permissions in a channel. Fetches only missing data.
   *
   * Threads inherit channel overrides from their parent. Posting requires `SendMessagesInThreads`.
   * Private threads also require membership.
   *
   * @throws If the channel belongs to another guild.
   */
  async permissionsIn(channel: Channel.Resolvable) {
    const { channels } = this.client;
    const known = typeof channel === 'string' ? channels['~get']({ id: channel }) : channel;
    const { id, guildId, '~data': data } = await known['~fetchPermitting']();
    // Check the guild first, as owners and administrators skip the overwrites
    if (guildId !== this.guild.id)
      throw new WrongGuildError({
        resource: 'channel',
        id,
        expected: this.guild.id,
        actual: guildId,
      });

    const member = this.roleIds ? this : await this.fetch();
    let permissions = await member.fetchPermissions();
    if (permissions.has(PermissionFlagsBits.Administrator)) return permissions;

    // In order: @everyone, then all matching roles together, then the member
    for (const step of [[guildId], member.roleIds!, [this.id]]) {
      const applied = data.permission_overwrites!.filter(({ id }) => step.includes(id));
      permissions = permissions
        .remove(applied.map(({ deny }) => BigInt(deny)))
        .add(applied.map(({ allow }) => BigInt(allow)));
    }

    // Without ViewChannel, no channel permissions are effective
    if (!permissions.has(PermissionFlagsBits.ViewChannel)) return new PermissionsBitField();
    return member.timedOutUntil ? this['~restrict'](permissions) : permissions;
  }

  /**
   * Checks whether this member outranks a role or another member. Fetches only missing data.
   *
   * The guild owner outranks all other members. A member cannot outrank themselves. Otherwise, the
   * member's highest role must be strictly higher than the target's.
   *
   * @throws If the target belongs to another guild.
   */
  async outranks(target: PartialGuildMember | PartialRole) {
    const isMember = target instanceof PartialGuildMember;
    if (target.guild.id !== this.guild.id)
      throw new WrongGuildError({
        resource: isMember ? 'member' : 'role',
        id: target.id,
        expected: this.guild.id,
        actual: target.guild.id,
      });

    const { guild, roleIds } = await this['~withRoles']();
    if (isMember && (target.id === this.id || target.id === guild.ownerId)) return false;
    if (guild.ownerId === this.id) return true;

    const theirs = isMember ? (target.roleIds ?? (await target.fetch()).roleIds) : [target.id];
    const roles = await guild['~fetchRoles']([guild.id, ...roleIds, ...theirs]);

    // Skip @everyone because every member has it
    const [highest] = [...roles.values()]
      .filter(({ id }) => id !== guild.id && (roleIds.includes(id) || theirs.includes(id)))
      .sort((a, b) => b.comparePositionTo(a));
    return highest !== undefined && !theirs.includes(highest.id);
  }

  // Discord can omit member roles. Identifying the owner also requires a full guild
  async '~withRoles'(): Promise<{
    guild: Guild;
    roleIds: readonly Snowflake[];
    timedOutUntil: Date | undefined;
  }> {
    const { roleIds, timedOutUntil } = this.roleIds ? this : await this.fetch();
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return { guild, roleIds: roleIds!, timedOutUntil };
  }

  '~calculate'(
    ids: readonly Snowflake[],
    roles: ReadonlyCollection<Snowflake, Role>,
    timedOutUntil: Date | undefined,
  ) {
    const permissions = new PermissionsBitField(ids.map((id) => roles.get(id)?.permissions ?? 0n));
    if (permissions.has(PermissionFlagsBits.Administrator)) return PermissionsBitField['~all'];
    return timedOutUntil ? this['~restrict'](permissions) : permissions;
  }

  // A timeout leaves only these, whatever the roles and overwrites allow
  '~restrict'(permissions: PermissionsBitField) {
    const { ViewChannel, ReadMessageHistory } = PermissionFlagsBits;
    return new PermissionsBitField(permissions.valueOf() & (ViewChannel | ReadMessageHistory));
  }

  /**
   * Updates the member.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new member object. The original is unchanged.
   */
  async edit(options: GuildMember.EditOptions, reason?: string) {
    return this.guild.members.edit(this, options, reason);
  }

  /**
   * Times the member out for up to 28 days.
   *
   * @param duration Length in milliseconds from now. Pass `null` to end the timeout early.
   * @param reason Reason recorded in the audit log.
   * @returns A new member object. The original is unchanged.
   */
  async timeout(duration: number | null, reason?: string) {
    const until = duration ? new Date(Date.now() + duration).toISOString() : null;
    return this.edit({ communicationDisabledUntil: until }, reason);
  }

  /** Kicks the member from the guild. */
  async kick(reason?: string) {
    await this.guild.members.kick(this, reason);
  }

  /** Bans the member from the guild. */
  async ban(options?: Ban.Options, reason?: string) {
    await this.guild.bans.create(this.id, options, reason);
  }
}

export namespace GuildMember {
  /** Guild member or the member's user ID. */
  export type Resolvable = Snowflake | PartialGuildMember;

  /** Guild member payload. Discord includes the bio only after the bot edits its own profile. */
  export type Data = APIGuildMember & { bio?: string | null };

  /** Editable guild member properties. */
  export type EditOptions = Payload.Write<RESTPatchAPIGuildMemberJSONBody>;
}

/** A user's membership in one guild. */
export class GuildMember extends PartialGuildMember<GuildMember.Data> {
  declare readonly user: User;

  constructor(client: Client, data: GuildMember.Data, guild: PartialGuild) {
    super(client, data, guild);
    this.user = client.users['~cache'].add(data.user);
  }

  override '~patch'(data: Partial<GuildMember.Data>) {
    if (data.user) this.user['~patch'](data.user);
    return super['~patch'](data);
  }
  // Copy both objects because member patches also update the user. Use the member's original user
  // data because another guild may already have updated the cached user
  override '~copy'() {
    return Object.assign(super['~copy'](), { user: new User(this.client, this['~data'].user) });
  }

  override get displayName() {
    return super.displayName!;
  }
  override displayAvatarUrl(options?: ImageURLOptions) {
    return super.displayAvatarUrl(options)!;
  }

  /**
   * Bot's bio in this guild. Only available on the member that `guild.members.editMe` returns, as
   * Discord leaves it out everywhere else.
   */
  get bio() {
    return this['~data'].bio ?? undefined;
  }

  get flags() {
    return new GuildMemberFlagsBitField(this['~data'].flags);
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getMember(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }
}
