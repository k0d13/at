import type { APIAuditLogEntry, APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { PartialGuild } from './guild.js';
import type { PartialUser } from './user.js';

export namespace AuditLogEntry {
  /**
   * What Discord sends of an audit log entry, with the user who did it.
   *
   * Discord sends who did it apart from the entry, and only when fetching.
   */
  export type Data = APIAuditLogEntry & { user?: APIUser };
}

/** One action in a guild's audit log. */
export class AuditLogEntry extends BaseSnowflake<AuditLogEntry.Data> {
  readonly guild: PartialGuild;

  /** Who did it, if that is known. */
  readonly user: PartialUser | undefined;

  constructor(client: Client, data: AuditLogEntry.Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;

    if (data.user) this.user = client.users['~add'](data.user);
    else if (data.user_id) this.user = client.users['~get']({ id: data.user_id });
  }

  get type() {
    return this['~data'].action_type;
  }

  /** What this is the id of depends on the type. */
  get targetId() {
    return this['~data'].target_id ?? undefined;
  }
  get reason() {
    return this['~data'].reason;
  }

  /** Each has the name Discord gives what changed, such as `rate_limit_per_user`. */
  get changes() {
    return Payload.read(this['~data'].changes ?? []);
  }
  get options() {
    return Payload.read(this['~data'].options);
  }
}
