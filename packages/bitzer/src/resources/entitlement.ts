import type { APIEntitlement } from 'discord-api-types/v10';
import { Resource } from './resource.js';

export class Entitlement extends Resource<APIEntitlement> {
  get id() {
    return this['~data'].id;
  }

  get type() {
    return this['~data'].type;
  }
  get skuId() {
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

  complete() {
    return true;
  }

  async fetch() {
    const data = await this.client.api.monetization //
      .getEntitlement(this.applicationId, this.id);
    this['~patch'](data);
    return this;
  }

  // Only for ones made with createTestEntitlement
  async delete() {
    await this.client.api.monetization //
      .deleteTestEntitlement(this.applicationId, this.id);
  }

  async consume() {
    await this.client.api.monetization //
      .consumeEntitlement(this.applicationId, this.id);
    this['~patch']({ consumed: true });
    return this;
  }
}
