import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import {
  type APIApplication,
  type APIEntitlement,
  EntitlementOwnerType,
  type RESTPatchCurrentApplicationJSONBody,
  type RESTPostAPIApplicationEmojiJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ApplicationCommandManager } from '#/managers/application-command-manager.js';
import { Payload } from '#/utils/payload.js';
import { Emoji } from './emoji.js';
import { Entitlement } from './entitlement.js';
import { type Guild, PartialGuild } from './guild.js';
import { Product } from './product.js';
import { Resource } from './resource.js';
import type { PartialUser, User } from './user.js';

export namespace Application {
  export type EditOptions = Payload.Body<RESTPatchCurrentApplicationJSONBody>;

  export interface EntitlementsOptions {
    user?: User.Resolvable;
    guild?: Guild.Resolvable;
    products?: readonly Product.Resolvable[];
    excludeEnded?: boolean;
    before?: Snowflake;
    after?: Snowflake;
    limit?: number;
  }
}

export class Application extends Resource<APIApplication> {
  readonly commands: ApplicationCommandManager;

  constructor(client: Client, data: APIApplication) {
    super(client, data);
    this.commands = new ApplicationCommandManager(this);
  }

  get id() {
    return this['~data'].id;
  }
  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get icon() {
    return this['~data'].icon;
  }

  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.appIcon(this.id, hash, options) : undefined;
  }

  get description() {
    return this['~data'].description;
  }

  // While this is set, the gateway gets no interactions
  get interactionsEndpointUrl() {
    return this['~data'].interactions_endpoint_url ?? undefined;
  }
  get guildCount() {
    return this['~data'].approximate_guild_count;
  }

  complete() {
    return true;
  }

  async fetch() {
    const data = await this.client.api.applications.getCurrent();
    this['~patch'](data);
    return this;
  }

  async fetchEmoji(id: Snowflake) {
    const data = await this.client.api.applications.getEmoji(this.id, id);
    return new Emoji(this.client, data, this);
  }

  async fetchEmojis() {
    const { items } = await this.client.api.applications.getEmojis(this.id);
    return new Collection(items.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  async fetchProducts() {
    const products = await this.client.api.monetization.getSKUs(this.id);
    return new Collection(products.map((data) => [data.id, new Product(this.client, data)]));
  }

  // What people have bought, up to 100 at a time
  async fetchEntitlements({
    user,
    guild,
    products,
    excludeEnded,
    ...page
  }: Application.EntitlementsOptions = {}) {
    const entitlements = await this.client.api.monetization.getEntitlements(this.id, {
      ...page,
      user_id: user && this.client.users.resolveId(user),
      guild_id: guild && this.client.guilds.resolveId(guild),
      sku_ids: products
        ?.map((product) => (typeof product === 'string' ? product : product.id))
        .join(','),
      exclude_ended: excludeEnded,
    });

    return new Collection(
      entitlements.map((data) => [data.id, new Entitlement(this.client, data)]),
    );
  }

  async edit(options: Application.EditOptions) {
    const body = Payload.write<RESTPatchCurrentApplicationJSONBody>(options);
    this['~patch'](await this.client.api.applications.editCurrent(body));
    return this;
  }

  async createEmoji(options: Emoji.ApplicationOptions) {
    const body = Payload.write<RESTPostAPIApplicationEmojiJSONBody>(options);
    const data = await this.client.api.applications.createEmoji(this.id, body);
    return new Emoji(this.client, data, this);
  }

  // As if they had bought a subscription, to try it out without paying
  async createTestEntitlement(product: Product.Resolvable, owner: PartialUser | PartialGuild) {
    const isGuild = owner instanceof PartialGuild;
    const data = await this.client.api.monetization.createTestEntitlement(this.id, {
      sku_id: typeof product === 'string' ? product : product.id,
      owner_id: owner.id,
      owner_type: isGuild ? EntitlementOwnerType.Guild : EntitlementOwnerType.User,
    });
    return new Entitlement(this.client, data as APIEntitlement);
  }

  // Commands only in one guild, which are separate from the ones everywhere
  commandsIn(guild: Guild.Resolvable) {
    return new ApplicationCommandManager(this, this.client.guilds.resolveId(guild));
  }
}
