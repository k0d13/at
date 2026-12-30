import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import {
  type APIApplication,
  type APIEntitlement,
  EntitlementOwnerType,
  type RESTPatchCurrentApplicationJSONBody,
  type RESTPostAPIApplicationEmojiJSONBody,
  type RESTPutAPIApplicationRoleConnectionMetadataJSONBody,
  type Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ApplicationCommandManager } from '#/managers/application-command-manager.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import { Emoji } from './emoji.js';
import { Entitlement } from './entitlement.js';
import { type Guild, PartialGuild } from './guild.js';
import { Product } from './product.js';
import type { PartialUser, User } from './user.js';

export namespace Application {
  /** What can be changed about the application. */
  export type EditOptions = Payload.Body<RESTPatchCurrentApplicationJSONBody>;

  /** Something that a guild can require for a linked role. */
  export type RoleConnectionMetadata =
    Payload.Body<RESTPutAPIApplicationRoleConnectionMetadataJSONBody>[number];

  /** Which entitlements to get. */
  export interface EntitlementsOptions {
    /** Only those of this user */
    user?: User.Resolvable;
    /** Only those of this guild */
    guild?: Guild.Resolvable;
    /** Only those for these products */
    products?: readonly Product.Resolvable[];
    /** Leave out those that have ended */
    excludeEnded?: boolean;
    /** Only entitlements before this id */
    before?: Snowflake;
    /** Only entitlements after this id */
    after?: Snowflake;
    /** From 1 to 100, 100 if not given */
    limit?: number;
  }
}

/** A Discord application, which is what the client's bot belongs to. */
export class Application extends BaseSnowflake<APIApplication> {
  readonly commands: ApplicationCommandManager;

  constructor(client: Client, data: APIApplication) {
    super(client, data);
    this.commands = new ApplicationCommandManager(this);
  }

  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get icon() {
    return this['~data'].icon ?? undefined;
  }

  /** Get the URL of its icon, if it has one. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.appIcon(this.id, hash, options) : undefined;
  }

  get description() {
    return this['~data'].description;
  }

  /** While this is set, the gateway gets no interactions. */
  get interactionsEndpointUrl() {
    return this['~data'].interactions_endpoint_url ?? undefined;
  }

  /** Approximate. */
  get guildCount() {
    return this['~data'].approximate_guild_count;
  }

  /** Fetch the application again. */
  async fetch() {
    const data = await this.client.api.applications.getCurrent();
    this['~patch'](data);
    return this;
  }

  /** Fetch one of its emojis. */
  async fetchEmoji(id: Snowflake) {
    const data = await this.client.api.applications.getEmoji(this.id, id);
    return new Emoji(this.client, data, this);
  }

  /** Fetch all of its emojis. */
  async fetchEmojis() {
    const { items } = await this.client.api.applications.getEmojis(this.id);
    return new Collection(items.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  /** Fetch what it has for sale. */
  async fetchProducts() {
    const products = await this.client.api.monetization.getSKUs(this.id);
    return new Collection(products.map((data) => [data.id, new Product(this.client, data)]));
  }

  /** Fetch what people have bought, up to 100 at a time. */
  async fetchEntitlements({
    user,
    guild,
    products,
    excludeEnded,
    ...page
  }: Application.EntitlementsOptions = {}) {
    const entitlements = await this.client.api.monetization.getEntitlements(this.id, {
      ...page,
      user_id: user && Base['~resolveId'](user),
      guild_id: guild && Base['~resolveId'](guild),
      sku_ids: products?.map((product) => Base['~resolveId'](product)).join(','),
      exclude_ended: excludeEnded,
    });

    return new Collection(
      entitlements.map((data) => [data.id, new Entitlement(this.client, data)]),
    );
  }

  /** Fetch what guilds can require for a linked role. */
  async fetchRoleConnectionMetadata() {
    return Payload.read(await this.client.api.roleConnections.getMetadataRecords(this.id));
  }

  /**
   * Change the application.
   *
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Application.EditOptions) {
    const body = Payload.write<RESTPatchCurrentApplicationJSONBody>(options);
    return this['~copy']()['~patch'](await this.client.api.applications.editCurrent(body));
  }

  /** Create an emoji that belongs to the application. */
  async createEmoji(options: Emoji.ApplicationOptions) {
    const body = Payload.write<RESTPostAPIApplicationEmojiJSONBody>(options);
    const data = await this.client.api.applications.createEmoji(this.id, body);
    return new Emoji(this.client, data, this);
  }

  /** Replace what guilds can require for a linked role, with up to 5 records. */
  async setRoleConnectionMetadata(records: readonly Application.RoleConnectionMetadata[]) {
    const body = records.map((record) => Payload.write(record));
    const data = await this.client.api.roleConnections.updateMetadataRecords(this.id, body);
    return Payload.read(data);
  }

  /** Give a user or guild a test entitlement, to try a subscription without paying. */
  async createTestEntitlement(product: Product.Resolvable, owner: PartialUser | PartialGuild) {
    const isGuild = owner instanceof PartialGuild;
    const data = await this.client.api.monetization.createTestEntitlement(this.id, {
      sku_id: Base['~resolveId'](product),
      owner_id: owner.id,
      owner_type: isGuild ? EntitlementOwnerType.Guild : EntitlementOwnerType.User,
    });
    return new Entitlement(this.client, data as APIEntitlement);
  }

  /** Manage the commands of one guild, which are separate from the global ones. */
  commandsIn(guild: Guild.Resolvable) {
    return new ApplicationCommandManager(this, Base['~resolveId'](guild));
  }
}
