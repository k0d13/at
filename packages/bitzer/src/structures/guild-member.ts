import type { ImageURLOptions } from '@discordjs/rest';
import type {
  APIGuildMember,
  RESTPatchAPIGuildMemberJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { GuildMemberFlagsBitField } from '#/utils/bit-fields/guild-member-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { Guild, PartialGuild } from './guild.js';
import type { Role } from './role.js';
import { PartialUser, type User } from './user.js';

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
    return guild.members.fetch(this.id);
  }

  /**
   * Change the member.
   *
   * @param reason Shown in the audit log
   */
  async edit(options: GuildMember.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .editMember(this.guild.id, this.id, Payload.write(options), { reason });
    this['~patch'](data as Partial<Data>);
    return this;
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
    const { roles } = this['~data'];
    if (roles && !roles.includes(id)) this['~patch']({ roles: [...roles, id] } as Partial<Data>);
  }

  /** Take a role from the member. */
  async removeRole(role: Role.Resolvable, reason?: string) {
    const id = Base['~resolveId'](role);
    await this.client.api.guilds //
      .removeRoleFromMember(this.guild.id, this.id, id, { reason });
    const roles = this['~data'].roles?.filter((role) => role !== id);
    if (roles) this['~patch']({ roles } as Partial<Data>);
  }

  /** Remove the member from the guild. */
  async kick(reason?: string) {
    await this.client.api.guilds.removeMember(this.guild.id, this.id, { reason });
    if (this.guild.complete()) this.guild.members['~remove'](this.id);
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

  // The user is patched along with the member, so has to be copied along with it too
  override '~copy'() {
    return Object.assign(super['~copy'](), { user: this.user['~copy']() });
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
