import { Collection } from '@discordjs/collection';
import { type APIEntitlement, EntitlementOwnerType, type Snowflake } from 'discord-api-types/v10';
import type { Application } from '#/structures/application.js';
import { Base } from '#/structures/base.js';
import { Entitlement } from '#/structures/entitlement.js';
import { type Guild, PartialGuild } from '#/structures/guild.js';
import type { SKU } from '#/structures/sku.js';
import type { PartialUser, User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

export namespace EntitlementManager {
  /** Filters and pagination for application entitlements. */
  export interface FetchOptions {
    /** Restricts results to this user. */
    user?: User.Resolvable;
    /** Restricts results to this guild. */
    guild?: Guild.Resolvable;
    /** Restricts results to these SKUs. */
    skus?: readonly SKU.Resolvable[];
    /** Excludes entitlements that have ended. */
    excludeEnded?: boolean;
    /** Excludes deleted entitlements. Defaults to true. */
    excludeDeleted?: boolean;
    /** Only entitlements before this ID. */
    before?: Snowflake;
    /** Only entitlements after this ID. */
    after?: Snowflake;
    /** Page size from 1 to 100. Defaults to 100. */
    limit?: number;
  }
}

/** Manages access to the application's SKUs. Entitlements are never cached. */
export class EntitlementManager extends BaseManager {
  readonly #application: Application;

  constructor(application: Application) {
    super(application.client);
    this.#application = application;
  }

  /** Fetches an entitlement. */
  fetch(entitlement: Entitlement.Resolvable): Promise<Entitlement>;
  /** Fetches up to 100 entitlements per request. */
  fetch(options?: EntitlementManager.FetchOptions): Promise<Collection<Snowflake, Entitlement>>;
  async fetch(target: Entitlement.Resolvable | EntitlementManager.FetchOptions = {}) {
    const { monetization } = this.client.api;
    if (typeof target === 'string' || target instanceof Entitlement) {
      const id = Base['~resolveId'](target);
      const data = await monetization.getEntitlement(this.#application.id, id);
      return new Entitlement(this.client, data);
    }

    const { user, guild, skus, excludeEnded, excludeDeleted, ...page } = target;
    const entitlements = await monetization.getEntitlements(this.#application.id, {
      ...page,
      user_id: user && Base['~resolveId'](user),
      guild_id: guild && Base['~resolveId'](guild),
      sku_ids: skus?.map((sku) => Base['~resolveId'](sku)).join(','),
      exclude_ended: excludeEnded,
      exclude_deleted: excludeDeleted,
    });

    return new Collection(
      entitlements.map((data) => [data.id, new Entitlement(this.client, data)]),
    );
  }

  /** Grants a test entitlement to a user or guild without a purchase. */
  async createTest(sku: SKU.Resolvable, owner: PartialUser | PartialGuild) {
    const isGuild = owner instanceof PartialGuild;
    const data = await this.client.api.monetization.createTestEntitlement(this.#application.id, {
      sku_id: Base['~resolveId'](sku),
      owner_id: owner.id,
      owner_type: isGuild ? EntitlementOwnerType.Guild : EntitlementOwnerType.User,
    });
    return new Entitlement(this.client, data as APIEntitlement);
  }

  /** Deletes a test entitlement created with `createTest`. */
  async deleteTest(entitlement: Entitlement.Resolvable) {
    await this.client.api.monetization //
      .deleteTestEntitlement(this.#application.id, Base['~resolveId'](entitlement));
  }

  /** Marks a consumable entitlement as used. */
  async consume(entitlement: Entitlement.Resolvable) {
    await this.client.api.monetization //
      .consumeEntitlement(this.#application.id, Base['~resolveId'](entitlement));
  }
}
