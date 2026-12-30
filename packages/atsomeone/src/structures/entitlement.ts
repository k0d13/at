import type { APIEntitlement, Snowflake } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

export namespace Entitlement {
  /** Entitlement or entitlement ID. */
  export type Resolvable = Snowflake | Entitlement;
}

/** Access to a product granted to a user or guild. */
export class Entitlement extends BaseSnowflake<APIEntitlement> {
  get type() {
    return this['~data'].type;
  }
  get productId() {
    return this['~data'].sku_id;
  }
  get applicationId() {
    return this['~data'].application_id;
  }
  get consumed() {
    return this['~data'].consumed ?? false;
  }
  get deleted() {
    return this['~data'].deleted;
  }

  get startsAt() {
    const starts = this['~data'].starts_at;
    return starts ? new Date(starts) : undefined;
  }

  get endsAt() {
    const ends = this['~data'].ends_at;
    return ends ? new Date(ends) : undefined;
  }

  /** Whether access has started and the entitlement is neither expired nor consumed. */
  get active() {
    const { startsAt, endsAt, deleted, consumed } = this;
    const now = new Date();
    if (deleted || consumed || (startsAt && startsAt > now)) return false;
    return !endsAt || endsAt > now;
  }

  get user() {
    const id = this['~data'].user_id;
    if (!id) return undefined;
    return this.client.users['~get']({ id });
  }

  get guild() {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  /** Fetches the latest entitlement data. */
  async fetch() {
    const data = await this.client.api.monetization //
      .getEntitlement(this.applicationId, this.id);
    this['~patch'](data);
    return this;
  }

  /** Deletes a test entitlement created with `entitlements.createTest`. */
  async delete() {
    await this.client.api.monetization //
      .deleteTestEntitlement(this.applicationId, this.id);
  }

  /**
   * Marks a consumable entitlement as used.
   *
   * @returns A new entitlement object. The original is unchanged.
   */
  async consume() {
    await this.client.api.monetization //
      .consumeEntitlement(this.applicationId, this.id);
    return this['~copy']()['~patch']({ consumed: true });
  }
}
