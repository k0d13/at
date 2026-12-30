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
  /** Editable application properties. */
  export type EditOptions = Payload.Body<RESTPatchCurrentApplicationJSONBody>;

  /** A requirement that guild admins can apply to a linked role. */
  export type RoleConnectionMetadata =
    Payload.Body<RESTPutAPIApplicationRoleConnectionMetadataJSONBody>[number];

  /** Filters and pagination for application entitlements. */
  export interface EntitlementsOptions {
    /** Restricts results to this user. */
    user?: User.Resolvable;
    /** Restricts results to this guild. */
    guild?: Guild.Resolvable;
    /** Restricts results to these products. */
    products?: readonly Product.Resolvable[];
    /** Excludes entitlements that have ended. */
    excludeEnded?: boolean;
    /** Only entitlements before this ID. */
    before?: Snowflake;
    /** Only entitlements after this ID. */
    after?: Snowflake;
    /** Page size from 1 to 100. Defaults to 100. */
    limit?: number;
  }
}

/** Discord application associated with the bot. */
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

  /** Returns the application icon URL, if available. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.appIcon(this.id, hash, options) : undefined;
  }

  get description() {
    return this['~data'].description;
  }

  /** Interactions go to this HTTP endpoint instead of the gateway while the URL is set. */
  get interactionsEndpointUrl() {
    return this['~data'].interactions_endpoint_url ?? undefined;
  }

  /** Approximate number of guilds that have installed the application. */
  get guildCount() {
    return this['~data'].approximate_guild_count;
  }

  /** Fetches the latest application data. */
  async fetch() {
    const data = await this.client.api.applications.getCurrent();
    this['~patch'](data);
    return this;
  }

  /** Fetches an application emoji by ID. */
  async fetchEmoji(id: Snowflake) {
    const data = await this.client.api.applications.getEmoji(this.id, id);
    return new Emoji(this.client, data, this);
  }

  /** Fetches all application emojis. */
  async fetchEmojis() {
    const { items } = await this.client.api.applications.getEmojis(this.id);
    return new Collection(items.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  /** Fetches the application's products. */
  async fetchProducts() {
    const products = await this.client.api.monetization.getSKUs(this.id);
    return new Collection(products.map((data) => [data.id, new Product(this.client, data)]));
  }

  /** Fetches up to 100 product entitlements per request. */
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

  /** Fetches the application's linked role requirements. */
  async fetchRoleConnectionMetadata() {
    return Payload.read(await this.client.api.roleConnections.getMetadataRecords(this.id));
  }

  /**
   * Updates the application.
   *
   * @returns A new application object. The original is unchanged.
   */
  async edit(options: Application.EditOptions) {
    const body = Payload.write<RESTPatchCurrentApplicationJSONBody>(options);
    return this['~copy']()['~patch'](await this.client.api.applications.editCurrent(body));
  }

  /** Creates an application emoji. */
  async createEmoji(options: Emoji.ApplicationOptions) {
    const body = Payload.write<RESTPostAPIApplicationEmojiJSONBody>(options);
    const data = await this.client.api.applications.createEmoji(this.id, body);
    return new Emoji(this.client, data, this);
  }

  /** Replaces all linked role requirements with up to five metadata records. */
  async setRoleConnectionMetadata(records: readonly Application.RoleConnectionMetadata[]) {
    const body = records.map((record) => Payload.write(record));
    const data = await this.client.api.roleConnections.updateMetadataRecords(this.id, body);
    return Payload.read(data);
  }

  /** Grants a test entitlement to a user or guild without a purchase. */
  async createTestEntitlement(product: Product.Resolvable, owner: PartialUser | PartialGuild) {
    const isGuild = owner instanceof PartialGuild;
    const data = await this.client.api.monetization.createTestEntitlement(this.id, {
      sku_id: Base['~resolveId'](product),
      owner_id: owner.id,
      owner_type: isGuild ? EntitlementOwnerType.Guild : EntitlementOwnerType.User,
    });
    return new Entitlement(this.client, data as APIEntitlement);
  }

  /**
   * Returns the guild's command manager. Guild commands are registered separately from global
   * commands.
   */
  commandsIn(guild: Guild.Resolvable) {
    return new ApplicationCommandManager(this, Base['~resolveId'](guild));
  }
}
