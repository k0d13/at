import type { APIAuditLogEntry, APIUser } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { PartialGuild } from './guild.js';
import type { PartialUser, User } from './user.js';

export namespace AuditLogEntry {
  /**
   * Discord audit log entry with its actor, when available. Discord supplies actor details
   * separately when fetching the log.
   */
  export type Data = APIAuditLogEntry & { user?: APIUser };
}

/** A single action recorded in a guild's audit log. */
export class AuditLogEntry extends BaseSnowflake<AuditLogEntry.Data> {
  readonly guild: PartialGuild;

  /** User responsible for the action, if known. */
  readonly user: PartialUser | undefined;

  constructor(client: Client, data: AuditLogEntry.Data, guild: PartialGuild, actor?: User) {
    super(client, data);
    this.guild = guild;

    if (actor) this.user = actor;
    else if (data.user) this.user = client.users['~cache'].add(data.user);
    else if (data.user_id) this.user = client.users['~get']({ id: data.user_id });
  }

  get type() {
    return this['~data'].action_type;
  }

  /** Target ID. The type of resource it identifies depends on the action. */
  get targetId() {
    return this['~data'].target_id ?? undefined;
  }
  get reason() {
    return this['~data'].reason;
  }

  /**
   * List of changes. Each entry identifies the field by its Discord name, such as
   * `rate_limit_per_user`.
   */
  get changes() {
    return Payload.read(this['~data'].changes ?? []);
  }
  get options() {
    return Payload.read(this['~data'].options);
  }
}
