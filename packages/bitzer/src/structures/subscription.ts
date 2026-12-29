import type { APISubscription } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

/**
 * A user's recurring payment for products.
 *
 * To know what someone can use now, look at their entitlements instead.
 */
export class Subscription extends BaseSnowflake<APISubscription> {
  get status() {
    return this['~data'].status;
  }
  get productIds() {
    return this['~data'].sku_ids;
  }
  get entitlementIds() {
    return this['~data'].entitlement_ids;
  }

  get user() {
    return this.client.users['~get']({ id: this['~data'].user_id });
  }

  /** The start of the current period, which has been paid for. */
  get periodStartsAt() {
    return new Date(this['~data'].current_period_start);
  }
  get periodEndsAt() {
    return new Date(this['~data'].current_period_end);
  }

  get canceledAt() {
    const canceled = this['~data'].canceled_at;
    return canceled ? new Date(canceled) : undefined;
  }

  /** Fetch the subscription again. */
  async fetch() {
    const [productId] = this.productIds;
    const data = await this.client.api.monetization.getSKUSubscription(productId!, this.id);
    this['~patch'](data);
    return this;
  }
}
