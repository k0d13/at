import { Collection } from '@discordjs/collection';
import type { APISKU, Snowflake } from 'discord-api-types/v10';
import { SkuFlagsBitField } from '#/utils/bit-fields/sku-flags-bit-field.js';
import { Resource } from './resource.js';
import { Subscription } from './subscription.js';
import type { User } from './user.js';

export namespace Product {
  export type Resolvable = Snowflake | Product;

  export interface SubscriptionsOptions {
    before?: Snowflake;
    after?: Snowflake;
    limit?: number;
  }
}

// Something an application sells, which Discord calls a SKU
export class Product extends Resource<APISKU> {
  get id() {
    return this['~data'].id;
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
    return new SkuFlagsBitField(this['~data'].flags);
  }

  complete() {
    return true;
  }

  async fetchSubscription(id: Snowflake) {
    const data = await this.client.api.monetization.getSKUSubscription(this.id, id);
    return new Subscription(this.client, data);
  }

  // Up to 100 at a time. Discord only gives a bot one user's
  async fetchSubscriptions(user: User.Resolvable, options: Product.SubscriptionsOptions = {}) {
    const subscriptions = await this.client.api.monetization.getSKUSubscriptions(this.id, {
      ...options,
      user_id: this.client.users.resolveId(user),
    });

    return new Collection(
      subscriptions.map((data) => [data.id, new Subscription(this.client, data)]),
    );
  }
}
