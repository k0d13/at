import type { APISKU, Snowflake } from 'discord-api-types/v10';
import { SubscriptionManager } from '#/managers/subscription-manager.js';
import { SKUFlagsBitField } from '#/utils/bit-fields/sku-flags-bit-field.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace SKU {
  /** SKU or SKU ID. */
  export type Resolvable = Snowflake | SKU;
}

/** An item or subscription sold by an application. */
export class SKU extends BaseSnowflake<APISKU> {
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
    return new SKUFlagsBitField(this['~data'].flags);
  }
}
