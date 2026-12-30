import type { APIGuildIntegration, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { PartialGuild } from './guild.js';

export namespace PartialIntegration {
  /** Minimum integration data, consisting of its ID. */
  export type Data = Pick<Integration.Data, 'id'> & Partial<Integration.Data>;
}

/** Partial guild integration, as received in deletion events. */
export class PartialIntegration<
  Data extends PartialIntegration.Data = PartialIntegration.Data,
> extends BaseSnowflake<Data> {
  readonly guild: PartialGuild;

  constructor(client: Client, data: Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
  }

  override toString() {
    return this['~data'].name ?? this.id;
  }

  get name(): Data['name'] {
    return this['~data'].name;
  }

  /** Application ID for bot integrations, otherwise `undefined`. */
  get applicationId() {
    return this['~data'].application?.id ?? this['~data'].application_id;
  }

  override complete(): this is Integration {
    return this instanceof Integration;
  }

  /**
   * Removes the integration, kicks its bot and deletes its webhooks.
   *
   * @param reason Reason recorded in the audit log.
   */
  async delete(reason?: string) {
    await this.client.api.guilds.deleteIntegration(this.guild.id, this.id, { reason });
  }
}

export namespace Integration {
  /** Discord integration payload. Deletion events supply the application ID separately. */
  export type Data = APIGuildIntegration & { application_id?: Snowflake };
}

/** External service connected to a guild, such as a bot or a streaming channel. */
export class Integration extends PartialIntegration<Integration.Data> {
  /** Service type, such as `discord` for bots or `twitch` for Twitch. */
  get type() {
    return this['~data'].type;
  }
  get enabled() {
    return this['~data'].enabled;
  }

  /** Account linked to the external service. */
  get account() {
    return this['~data'].account;
  }

  /** Application associated with a bot integration, otherwise `undefined`. */
  get application() {
    return Payload.read(this['~data'].application);
  }
  get scopes() {
    return this['~data'].scopes ?? [];
  }

  /** Whether Discord has disconnected the integration. */
  get revoked() {
    return this['~data'].revoked;
  }

  /** Role assigned to subscribers. */
  get roleId() {
    return this['~data'].role_id;
  }
  get subscriberCount() {
    return this['~data'].subscriber_count;
  }

  /** What happens to members when their subscription expires. */
  get expireBehavior() {
    return this['~data'].expire_behavior;
  }

  /** Days between a subscription expiring and `expireBehavior` taking effect. */
  get expireGracePeriod() {
    return this['~data'].expire_grace_period;
  }

  /** Whether the integration syncs emoticons. Only for Twitch. */
  get emoticonsEnabled() {
    return this['~data'].enable_emoticons;
  }
  get syncing() {
    return this['~data'].syncing;
  }

  get syncedAt() {
    const synced = this['~data'].synced_at;
    return synced ? new Date(synced) : undefined;
  }

  /** User who added the integration. */
  get user() {
    const { user } = this['~data'];
    return user && this.client.users['~get'](user);
  }
}
