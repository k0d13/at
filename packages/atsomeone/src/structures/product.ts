import type { APISKU, Snowflake } from 'discord-api-types/v10';
import { SubscriptionManager } from '#/managers/subscription-manager.js';
import { ProductFlagsBitField } from '#/utils/bit-fields/product-flags-bit-field.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace Product {
  /** Product or product ID. */
  export type Resolvable = Snowflake | Product;
}

/** A product sold by an application, also called a SKU. */
export class Product extends BaseSnowflake<APISKU> {
  get subscriptions(): SubscriptionManager {
    return this['~keep']('subscriptions', new SubscriptionManager(this));
  }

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
}
