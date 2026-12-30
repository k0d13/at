import type { APIEntitlement } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

/** What a user or guild has access to, from a product. */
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

  /** Whether it gives access now, so it has started, and has not ended or been used up. */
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

  /** Fetch the entitlement again. */
  async fetch() {
    const data = await this.client.api.monetization //
      .getEntitlement(this.applicationId, this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Delete a test entitlement.
   *
   * Only for ones made with `createTestEntitlement`.
   */
  async delete() {
    await this.client.api.monetization //
      .deleteTestEntitlement(this.applicationId, this.id);
  }

  /**
   * Mark a consumable as used up.
   *
   * @returns A new object, as this one stays as it was
   */
  async consume() {
    await this.client.api.monetization //
      .consumeEntitlement(this.applicationId, this.id);
    return this['~copy']()['~patch']({ consumed: true });
  }
}
