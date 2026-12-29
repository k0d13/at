import type { APIGuildIntegration, Snowflake } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { PartialGuild } from './guild.js';

export namespace PartialIntegration {
  /** The least that is known of an integration: its id. */
  export type Data = Pick<Integration.Data, 'id'> & Partial<Integration.Data>;
}

/** An integration with only some of its data, such as one that was deleted. */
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

  /** The id of a bot's application. Undefined for any other type. */
  get applicationId() {
    return this['~data'].application?.id ?? this['~data'].application_id;
  }

  override complete(): this is Integration {
    return this instanceof Integration;
  }

  /**
   * Remove the integration, which kicks its bot and deletes its webhooks.
   *
   * @param reason Shown in the audit log
   */
  async delete(reason?: string) {
    await this.client.api.guilds.deleteIntegration(this.guild.id, this.id, { reason });
  }
}

export namespace Integration {
  /** Discord's integration. The application's id is by itself only when one is deleted. */
  export type Data = APIGuildIntegration & { application_id?: Snowflake };
}

/** Something connected to a guild, such as a bot, or a Twitch or YouTube channel. */
export class Integration extends PartialIntegration<Integration.Data> {
  /** Such as `discord` for a bot, or `twitch`. */
  get type() {
    return this['~data'].type;
  }
  get enabled() {
    return this['~data'].enabled;
  }

  /** The account on the other service. */
  get account() {
    return this['~data'].account;
  }

  /** The application of a bot. Undefined for any other type. */
  get application() {
    return Payload.read(this['~data'].application);
  }
  get scopes() {
    return this['~data'].scopes ?? [];
  }

  /** The role its subscribers get. */
  get roleId() {
    return this['~data'].role_id;
  }
  get subscriberCount() {
    return this['~data'].subscriber_count;
  }

  get syncedAt() {
    const synced = this['~data'].synced_at;
    return synced ? new Date(synced) : undefined;
  }

  /** Who added it. */
  get user() {
    const { user } = this['~data'];
    return user && this.client.users['~add'](user);
  }
}
