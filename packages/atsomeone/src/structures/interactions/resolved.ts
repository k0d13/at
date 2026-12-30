import type { APIInteractionDataResolved, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Attachment } from '../attachment.js';
import { type GuildMember, PartialGuildMember } from '../guild-member.js';
import type { Guild, PartialGuild } from '../guild.js';
import { PartialRole, type Role } from '../role.js';
import type { User } from '../user.js';

/** Resources Discord included with the interaction, available by ID without another request. */
export class Resolved {
  readonly client: Client;
  readonly '~data': APIInteractionDataResolved;
  readonly #guild: Guild | PartialGuild | undefined;
  readonly #users = new Map<Snowflake, User>();
  readonly #members = new Map<Snowflake, GuildMember | PartialGuildMember>();
  readonly #roles = new Map<Snowflake, Role | PartialRole>();

  // Cache resolved data on receipt. A later read could overwrite a newer event
  constructor(client: Client, data: APIInteractionDataResolved = {}, guild?: Guild | PartialGuild) {
    this.client = client;
    this['~data'] = data;
    this.#guild = guild;

    const { users = {}, members = {}, roles = {} } = data;
    for (const [id, user] of Object.entries(users))
      this.#users.set(id, client.users['~cache'].add(user));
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
        isWhole ? guild.roles['~cache'].add(role) : new PartialRole(client, role, guild),
      );
    }
  }

  /** Returns the resolved user or `undefined` if absent. */
  user(id: Snowflake) {
    return this.#users.get(id);
  }

  /** Returns the resolved member or `undefined` outside a guild or when member data is absent. */
  member(id: Snowflake) {
    return this.#members.get(id);
  }

  /** Returns the resolved role or `undefined` outside a guild or when role data is absent. */
  role(id: Snowflake) {
    return this.#roles.get(id);
  }

  /** Returns the resolved channel or `undefined` if absent. */
  channel(id: Snowflake) {
    const data = this['~data'].channels?.[id];
    if (!data) return undefined;

    const channel = this.client.channels['~get']({ ...data, guild_id: this.#guild?.id });
    // The permissions belong to this interaction's caller, so keep them off the cached channel
    const { permissions, app_permissions } = data;
    return channel['~copy']()['~patch']({ permissions, app_permissions });
  }

  /** Returns the resolved attachment or `undefined` if absent. */
  attachment(id: Snowflake) {
    const data = this['~data'].attachments?.[id];
    return data && new Attachment(this.client, data);
  }
}
