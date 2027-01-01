import { Collection } from '@discordjs/collection';
import type { Snowflake } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { SKU } from '#/structures/sku.js';
import { Subscription } from '#/structures/subscription.js';
import type { User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

export namespace SubscriptionManager {
  /** Filters and pagination for a user's subscriptions. */
  export interface FetchOptions {
    /** User to fetch subscriptions for. Bots can query one user at a time. */
    user: User.Resolvable;
    /** Only subscriptions before this subscription ID. */
    before?: Snowflake;
    /** Only subscriptions after this subscription ID. */
    after?: Snowflake;
    /** Page size from 1 to 100. Defaults to 50. */
    limit?: number;
  }
}

/** Manages subscriptions to one SKU. Subscriptions are never cached. */
export class SubscriptionManager extends BaseManager {
  readonly #sku: SKU;

  constructor(sku: SKU) {
    super(sku.client);
    this.#sku = sku;
  }

  /** Fetches a subscription. */
  fetch(subscription: Subscription.Resolvable): Promise<Subscription>;
  /** Fetches a user's subscriptions to the SKU, keyed by subscription ID. */
  fetch(options: SubscriptionManager.FetchOptions): Promise<Collection<Snowflake, Subscription>>;
  async fetch(target: Subscription.Resolvable | SubscriptionManager.FetchOptions) {
    const { monetization } = this.client.api;
    if (typeof target === 'string' || target instanceof Subscription) {
      const id = Base['~resolveId'](target);
      const data = await monetization.getSKUSubscription(this.#sku.id, id);
      return new Subscription(this.client, data);
    }

    const { user, ...page } = target;
    const subscriptions = await monetization.getSKUSubscriptions(this.#sku.id, {
      ...page,
      user_id: Base['~resolveId'](user),
    });

    return new Collection(
      subscriptions.map((data) => [data.id, new Subscription(this.client, data)]),
    );
  }
}
