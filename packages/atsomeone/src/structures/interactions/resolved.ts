import type { APIInteractionDataResolved, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { type GuildMember, PartialGuildMember } from '../guild-member.js';
import type { Guild, PartialGuild } from '../guild.js';
import { PartialRole, type Role } from '../role.js';
import type { User } from '../user.js';

/** What Discord sent along with an interaction for the ids in it, so nothing has to be fetched. */
export class Resolved {
  readonly client: Client;
  readonly '~data': APIInteractionDataResolved;
  readonly #guild: Guild | PartialGuild | undefined;
  readonly #users = new Map<Snowflake, User>();
  readonly #members = new Map<Snowflake, GuildMember | PartialGuildMember>();
  readonly #roles = new Map<Snowflake, Role | PartialRole>();

  // Cached here and not when they are read, as by then there could be something newer
  constructor(client: Client, data: APIInteractionDataResolved = {}, guild?: Guild | PartialGuild) {
    this.client = client;
    this['~data'] = data;
    this.#guild = guild;

    const { users = {}, members = {}, roles = {} } = data;
    for (const [id, user] of Object.entries(users)) this.#users.set(id, client.users['~add'](user));
    if (!guild) return;

    for (const [id, member] of Object.entries(members)) {
      const user = users[id];
      if (!user) continue;

      const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
      const whole = { ...member, user };
      this.#members.set(
        id,
        cached?.['~patch'](whole) ?? new PartialGuildMember(client, whole, guild),
      );
    }

    for (const [id, role] of Object.entries(roles)) {
      const isWhole = guild.complete();
      this.#roles.set(
        id,
        isWhole ? guild.roles['~add'](role) : new PartialRole(client, role, guild),
      );
    }
  }

  /** Get a user. Undefined if Discord did not send them. */
  user(id: Snowflake) {
    return this.#users.get(id);
  }

  /** Get a member. Undefined outside a guild, or if Discord did not send them. */
  member(id: Snowflake) {
    return this.#members.get(id);
  }

  /** Get a role. Undefined outside a guild, or if Discord did not send it. */
  role(id: Snowflake) {
    return this.#roles.get(id);
  }

  /** Get a channel. Undefined if Discord did not send it. */
  channel(id: Snowflake) {
    const data = this['~data'].channels?.[id];
    if (!data) return undefined;
    return this.client.channels['~get']({ ...data, guild_id: this.#guild?.id });
  }

  /** Get an attachment. Undefined if Discord did not send it. */
  attachment(id: Snowflake) {
    return Payload.read(this['~data'].attachments?.[id]);
  }
}
