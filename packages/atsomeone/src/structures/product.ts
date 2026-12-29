import { Collection } from '@discordjs/collection';
import type { APISKU, Snowflake } from 'discord-api-types/v10';
import { ProductFlagsBitField } from '#/utils/bit-fields/product-flags-bit-field.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import { Subscription } from './subscription.js';
import type { User } from './user.js';

export namespace Product {
  /** A product, or its id. */
  export type Resolvable = Snowflake | Product;

  /** Which subscriptions to get. */
  export interface SubscriptionsOptions {
    /** Only those before this subscription id */
    before?: Snowflake;
    /** Only those after this subscription id */
    after?: Snowflake;
    /** From 1 to 100, 50 by default */
    limit?: number;
  }
}

/** Something an application sells, which Discord calls a SKU. */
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

  /** Fetch one subscription to this product. */
  async fetchSubscription(id: Snowflake) {
    const data = await this.client.api.monetization.getSKUSubscription(this.id, id);
    return new Subscription(this.client, data);
  }

  /**
   * Fetch a user's subscriptions to this product, by id.
   *
   * Discord only gives a bot those of one user at a time, up to 100 at once.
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
