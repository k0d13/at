import type { ImageURLOptions } from '@discordjs/rest';
import type {
  APIGuildMember,
  RESTPatchAPIGuildMemberJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { GuildMemberFlagsBitField } from '#/utils/bit-fields/guild-member-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import type { Guild, PartialGuild } from './guild.js';
import { Resource } from './resource.js';
import type { Role } from './role.js';
import { PartialUser, type User } from './user.js';

export namespace PartialGuildMember {
  // Discord often leaves the user out, but always says whose member it is elsewhere
  export type Data = Partial<Omit<APIGuildMember, 'user'>> & { user: PartialUser.Data };
}

export class PartialGuildMember<
  D extends PartialGuildMember.Data = PartialGuildMember.Data,
> extends Resource<D> {
  readonly guild: PartialGuild;
  readonly user: PartialUser;

  constructor(client: Client, data: D, guild: PartialGuild) {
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

  get nickname(): D['nick'] {
    return this['~data'].nick;
  }
  get displayName(): string | undefined {
    return this.nickname ?? this.user.displayName;
  }
  get avatar(): D['avatar'] {
    return this['~data'].avatar;
  }

  // Only if they have one for this guild
  avatarUrl(options?: ImageURLOptions) {
    const hash = this['~data'].avatar;
    return hash
      ? this.client.rest.cdn.guildMemberAvatar(this.guild.id, this.id, hash, options)
      : undefined;
  }

  displayAvatarUrl(options?: ImageURLOptions): string | undefined {
    return this.avatarUrl(options) ?? this.user.displayAvatarUrl(options);
  }
  get banner(): D['banner'] {
    return this['~data'].banner;
  }

  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash
      ? this.client.rest.cdn.guildMemberBanner(this.guild.id, this.id, hash, options)
      : undefined;
  }

  get timedOutUntil() {
    const until = this['~data'].communication_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  get roleIds(): D['roles'] {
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

  // Has yet to pass the guild's membership screening
  get pending(): D['pending'] {
    return this['~data'].pending;
  }

  complete(): this is GuildMember {
    return this instanceof GuildMember;
  }

  async fetch(): Promise<GuildMember> {
    const guild = this.guild.complete() ? this.guild : await this.guild.fetch();
    return guild.members.fetch(this.id);
  }

  async edit(options: GuildMember.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .editMember(this.guild.id, this.id, Payload.write(options), { reason });
    this['~patch'](data as Partial<D>);
    return this;
  }

  // Up to 28 days away, or null to end one early
  async timeout(until: Date | null, reason?: string) {
    return this.edit({ communicationDisabledUntil: until?.toISOString() ?? null }, reason);
  }

  async addRole(role: Role.Resolvable, reason?: string) {
    const id = typeof role === 'string' ? role : role.id;
    await this.client.api.guilds //
      .addRoleToMember(this.guild.id, this.id, id, { reason });
    const { roles } = this['~data'];
    if (roles && !roles.includes(id)) this['~patch']({ roles: [...roles, id] } as Partial<D>);
  }

  async removeRole(role: Role.Resolvable, reason?: string) {
    const id = typeof role === 'string' ? role : role.id;
    await this.client.api.guilds //
      .removeRoleFromMember(this.guild.id, this.id, id, { reason });
    const roles = this['~data'].roles?.filter((role) => role !== id);
    if (roles) this['~patch']({ roles } as Partial<D>);
  }

  async kick(reason?: string) {
    await this.client.api.guilds.removeMember(this.guild.id, this.id, { reason });
    if (this.guild.complete()) this.guild.members['~remove'](this.id);
  }

  async ban(options?: Guild.BanOptions, reason?: string) {
    await this.guild.ban(this.id, options, reason);
  }
}

export namespace GuildMember {
  export type Resolvable = Snowflake | PartialGuildMember;
  export type EditOptions = Payload.Write<RESTPatchAPIGuildMemberJSONBody>;
}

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
