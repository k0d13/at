import type { APISubscription } from 'discord-api-types/v10';
import { Resource } from './resource.js';

// To know what someone can use now, look at their entitlements instead
export class Subscription extends Resource<APISubscription> {
  get id() {
    return this['~data'].id;
  }

  get status() {
    return this['~data'].status;
  }
  get skuIds() {
    return this['~data'].sku_ids;
  }
  get entitlementIds() {
    return this['~data'].entitlement_ids;
  }

  get user() {
    return this.client.users['~get']({ id: this['~data'].user_id });
  }

  // What has been paid for so far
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

  complete() {
    return true;
  }

  async fetch() {
    const [skuId] = this.skuIds;
    const data = await this.client.api.monetization.getSKUSubscription(skuId!, this.id);
    this['~patch'](data);
    return this;
  }
}
