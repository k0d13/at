import type { APIInteractionDataResolved, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { PartialGuildMember } from '../guild-member.js';
import type { Guild, PartialGuild } from '../guild.js';
import { PartialRole, type Role } from '../role.js';

// What Discord sent along with an interaction for the ids in it, so nothing has to be fetched
export class Resolved {
  readonly client: Client;
  readonly '~data': APIInteractionDataResolved;
  readonly '~guild': Guild | PartialGuild | undefined;

  constructor(client: Client, data: APIInteractionDataResolved = {}, guild?: Guild | PartialGuild) {
    this.client = client;
    this['~data'] = data;
    this['~guild'] = guild;
  }

  user(id: Snowflake) {
    const data = this['~data'].users?.[id];
    return data && this.client.users['~add'](data);
  }

  member(id: Snowflake) {
    const data = this['~data'].members?.[id];
    const user = this['~data'].users?.[id];
    if (!data || !user || !this['~guild']) return undefined;

    const guild = this['~guild'];
    const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
    if (cached) return cached['~patch']({ ...data, user });

    return new PartialGuildMember(this.client, { ...data, user }, guild);
  }

  role(id: Snowflake): Role | PartialRole | undefined {
    const data = this['~data'].roles?.[id];
    if (!data || !this['~guild']) return undefined;
    if (this['~guild'].complete()) return this['~guild'].roles['~add'](data);
    return new PartialRole(this.client, data, this['~guild']);
  }

  channel(id: Snowflake) {
    const data = this['~data'].channels?.[id];
    if (!data) return undefined;
    return this.client.channels['~get']({ ...data, guild_id: this['~guild']?.id });
  }

  attachment(id: Snowflake) {
    return Payload.read(this['~data'].attachments?.[id]);
  }
}
