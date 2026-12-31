import type { APISubscription, Snowflake } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

export namespace Subscription {
  /** Subscription or subscription ID. */
  export type Resolvable = Snowflake | Subscription;
}

/**
 * A user's recurring payment for products. Entitlements determine which products the user can
 * currently access.
 */
export class Subscription extends BaseSnowflake<APISubscription> {
  get status() {
    return this['~data'].status;
  }
  get productIds() {
    return this['~data'].sku_ids;
  }

  /** Products the subscription will renew with, if known. */
  get renewalProductIds() {
    return this['~data'].renewal_sku_ids ?? undefined;
  }
  get entitlementIds() {
    return this['~data'].entitlement_ids;
  }

  get user() {
    return this.client.users['~get']({ id: this['~data'].user_id });
  }

  /** Country code of the payment method. Only available through OAuth2. */
  get country() {
    return this['~data'].country;
  }

  /** Start of the current paid billing period. */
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

  /** Fetches the latest subscription data. */
  async fetch() {
    const [productId] = this.productIds;
    const data = await this.client.api.monetization.getSKUSubscription(productId!, this.id);
    this['~patch'](data);
    return this;
  }
}
