import type { ImageURLOptions } from '@discordjs/rest';
import {
  type APIGuildMember,
  type APIOverwrite,
  PermissionFlagsBits,
  type RESTPatchAPIGuildMemberJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { GuildMemberFlagsBitField } from '#/utils/bit-fields/guild-member-flags-bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import type { Guild, PartialGuild } from './guild.js';
import type { PartialRole, Role } from './role.js';
import { PartialUser, User } from './user.js';

export namespace PartialGuildMember {
  /**
   * What Discord sends of a partial member.
   *
   * Discord often leaves the user out, but always says whose member it is elsewhere.
   */
  export type Data = Partial<Omit<APIGuildMember, 'user'>> & { user: PartialUser.Data };
}

/** A member of a guild with only some of their data. */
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

  /** Get the URL of their avatar for this guild, if they have one. */
  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash
      ? this.client.rest.cdn.guildMemberAvatar(this.guild.id, this.id, hash, options)
      : undefined;
  }

  /** Get the URL of the avatar people see, falling back to that of the user. */
  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    return this.avatarUrl(options) ?? this.user.displayAvatarUrl(options);
  }
  get banner(): Data['banner'] {
    return this['~data'].banner;
  }

  /** Get the URL of their banner for this guild, if they have one. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash
      ? this.client.rest.cdn.guildMemberBanner(this.guild.id, this.id, hash, options)
      : undefined;
  }

  /** Undefined unless they are timed out now. */
  get timedOutUntil() {
    const until = this['~data'].communication_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  get roleIds(): Data['roles'] {
    return this['~data'].roles;
  }

  get joinedAt() {
    const joined = this['~data'].joined_at;
    return joined ? new Date(joined) : undefined;
  }

  get boostingSince() {
    const since = this['~data'].premium_since;
    return since ? new Date(since) : undefined;
  }

  /** Has yet to pass the guild's membership screening. */
  get pending(): Data['pending'] {
    return this['~data'].pending;
  }

  override complete(): this is GuildMember {
    return this instanceof GuildMember;
  }

  /** Fetch the whole member, fetching the guild first if it is partial. */
  async fetch(): Promise<GuildMember> {
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return guild.members['~add'](await this.client.api.guilds.getMember(guild.id, this.id));
  }

  /**
   * Fetch what the member can do in a channel, or in the guild as a whole.
   *
   * Only what is not known already is fetched. A thread goes by the channel it is in, but takes
   * `SendMessagesInThreads` to talk in, and a private one has to be joined too.
   *
   * @throws If the channel is not in the member's guild
   */
  async fetchPermissions(channel?: Channel.Resolvable) {
    // Before anything else, so that not even an owner passes for a channel in another guild
    const overwrites = channel === undefined ? undefined : await this['~fetchOverwrites'](channel);

    const { guild, roleIds, timedOutUntil } = await this['~withRoles']();
    const everything = new PermissionsBitField(Object.values(PermissionFlagsBits));
    if (guild.ownerId === this.id) return everything;

    const ids = [guild.id, ...roleIds];
    const roles = await guild['~fetchRoles'](ids);
    let permissions = new PermissionsBitField(ids.map((id) => roles.get(id)?.permissions ?? 0n));
    if (permissions.has(PermissionFlagsBits.Administrator)) return everything;

    if (overwrites) permissions = this['~overwrite'](permissions, overwrites, ids);
    if (!timedOutUntil) return permissions;

    const { ViewChannel, ReadMessageHistory } = PermissionFlagsBits;
    return new PermissionsBitField(permissions.valueOf() & (ViewChannel | ReadMessageHistory));
  }

  /**
   * Check whether the member is above another, or above a role, as they have to be to change it.
   *
   * The owner is above everyone. Nobody is above themselves, or someone with the same highest role.
   * Only what is not known already is fetched.
   *
   * @throws If the other is not in the member's guild
   */
  async outranks(target: PartialGuildMember | PartialRole) {
    if (target.guild.id !== this.guild.id)
      throw new Error(`${target.id} is not in the guild of member ${this.id}`);

    const { guild, roleIds } = await this['~withRoles']();
    const isMember = target instanceof PartialGuildMember;
    if (isMember && (target.id === this.id || target.id === guild.ownerId)) return false;
    if (guild.ownerId === this.id) return true;

    const theirs = isMember ? (target.roleIds ?? (await target.fetch()).roleIds) : [target.id];
    const roles = await guild['~fetchRoles']([guild.id, ...roleIds, ...theirs]);

    // Of two roles in the same position, the older is higher. @everyone is left out, as it is the
    // lowest and everyone has it
    const [highest] = [...roles.values()]
      .filter(({ id }) => id !== guild.id && (roleIds.includes(id) || theirs.includes(id)))
      .sort((a, b) => b.position - a.position || Number(BigInt(a.id) - BigInt(b.id)));
    return highest !== undefined && !theirs.includes(highest.id);
  }

  // Discord can leave out the roles, and the guild has to be whole to know who owns it
  async '~withRoles'(): Promise<{
    guild: Guild;
    roleIds: readonly Snowflake[];
    timedOutUntil: Date | undefined;
  }> {
    const { roleIds, timedOutUntil } = this;
    if (!roleIds) return this.fetch();

    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return { guild, roleIds, timedOutUntil };
  }

  async '~fetchOverwrites'(resolvable: Channel.Resolvable) {
    const { channels } = this.client;
    const known =
      typeof resolvable === 'string' ? channels['~get']({ id: resolvable }) : resolvable;
    const channel = await known['~fetchPermitting']();
    if (channel.guildId !== this.guild.id)
      throw new Error(`Channel ${channel.id} is not in the guild of member ${this.id}`);

    return channel['~data'].permission_overwrites!;
  }

  // Those for everyone, then for all of their roles together, then for only them
  '~overwrite'(
    base: PermissionsBitField,
    overwrites: readonly APIOverwrite[],
    [everyone, ...roleIds]: Snowflake[],
  ) {
    let permissions = base;
    for (const step of [[everyone], roleIds, [this.id]]) {
      const applied = overwrites.filter(({ id }) => step.includes(id));
      permissions = permissions
        .remove(applied.map(({ deny }) => BigInt(deny)))
        .add(applied.map(({ allow }) => BigInt(allow)));
    }

    // Nothing else can be done in a channel that they cannot see
    return permissions.has(PermissionFlagsBits.ViewChannel)
      ? permissions
      : new PermissionsBitField();
  }

  /**
   * Change the member.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: GuildMember.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .editMember(this.guild.id, this.id, Payload.write(options), { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /** Time the member out until up to 28 days away, or end one early with null. */
  async timeout(until: Date | null, reason?: string) {
    return this.edit({ communicationDisabledUntil: until?.toISOString() ?? null }, reason);
  }

  /** Give the member a role. */
  async addRole(role: Role.Resolvable, reason?: string) {
    const id = Base['~resolveId'](role);
    await this.client.api.guilds //
      .addRoleToMember(this.guild.id, this.id, id, { reason });
  }

  /** Take a role from the member. */
  async removeRole(role: Role.Resolvable, reason?: string) {
    const id = Base['~resolveId'](role);
    await this.client.api.guilds //
      .removeRoleFromMember(this.guild.id, this.id, id, { reason });
  }

  /** Remove the member from the guild. */
  async kick(reason?: string) {
    await this.client.api.guilds.removeMember(this.guild.id, this.id, { reason });
  }

  /** Ban the member from the guild. */
  async ban(options?: Guild.BanOptions, reason?: string) {
    await this.guild.ban(this.id, options, reason);
  }
}

export namespace GuildMember {
  /** A member, or their user's id. */
  export type Resolvable = Snowflake | PartialGuildMember;

  /** What can be changed about a member. */
  export type EditOptions = Payload.Write<RESTPatchAPIGuildMemberJSONBody>;
}

/** A user as a member of a guild. */
export class GuildMember extends PartialGuildMember<APIGuildMember> {
  declare readonly guild: Guild;
  declare readonly user: User;

  constructor(client: Client, data: APIGuildMember, guild: Guild) {
    super(client, data, guild);
    this.user = client.users['~add'](data.user);
  }

  override '~patch'(data: Partial<APIGuildMember>) {
    if (data.user) this.user['~patch'](data.user);
    return super['~patch'](data);
  }
  // Patching the member also patches their user, so both are copied. The data that came with the
  // member is used, as an event in another guild could have changed the user already
  override '~copy'() {
    return Object.assign(super['~copy'](), { user: new User(this.client, this['~data'].user) });
  }

  override get displayName() {
    return super.displayName!;
  }
  override displayAvatarUrl(options?: ImageURLOptions) {
    return super.displayAvatarUrl(options)!;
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
