import { Collection } from '@discordjs/collection';
import type { APISKU, Snowflake } from 'discord-api-types/v10';
import { ProductFlagsBitField } from '#/utils/bit-fields/product-flags-bit-field.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import { Subscription } from './subscription.js';
import type { User } from './user.js';

export namespace Product {
  /** Product or product ID. */
  export type Resolvable = Snowflake | Product;

  /** Pagination options for a user's subscriptions. */
  export interface SubscriptionsOptions {
    /** Only subscriptions before this subscription ID. */
    before?: Snowflake;
    /** Only subscriptions after this subscription ID. */
    after?: Snowflake;
    /** Page size from 1 to 100. Defaults to 50. */
    limit?: number;
  }
}

/** A product sold by an application, also called a SKU. */
export class Product extends BaseSnowflake<APISKU> {
  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get type() {
    return this['~data'].type;
  }
  get slug() {
    return this['~data'].slug;
  }
  get applicationId() {
    return this['~data'].application_id;
  }
  get flags() {
    return new ProductFlagsBitField(this['~data'].flags);
  }

  /** Fetches a single subscription to this product. */
  async fetchSubscription(id: Snowflake) {
    const data = await this.client.api.monetization.getSKUSubscription(this.id, id);
    return new Subscription(this.client, data);
  }

  /**
   * Fetches a user's subscriptions to this product, keyed by subscription ID. Bots can query one
   * user at a time, up to 100 subscriptions per page.
   */
  async fetchSubscriptions(user: User.Resolvable, options: Product.SubscriptionsOptions = {}) {
    const subscriptions = await this.client.api.monetization.getSKUSubscriptions(this.id, {
      ...options,
      user_id: Base['~resolveId'](user),
    });

    return new Collection(
      subscriptions.map((data) => [data.id, new Subscription(this.client, data)]),
    );
  }
}
