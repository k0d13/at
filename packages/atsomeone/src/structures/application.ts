import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type {
  APIApplication,
  RESTPatchCurrentApplicationJSONBody,
  RESTPutAPIApplicationRoleConnectionMetadataJSONBody,
} from 'discord-api-types/v10';
import { ApplicationCommandManager } from '#/managers/application-command-manager.js';
import { ApplicationEmojiManager } from '#/managers/application-emoji-manager.js';
import { EntitlementManager } from '#/managers/entitlement-manager.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import type { Guild } from './guild.js';
import { Product } from './product.js';

export namespace Application {
  /** Editable application properties. */
  export type EditOptions = Payload.Body<RESTPatchCurrentApplicationJSONBody>;

  /** A requirement that guild admins can apply to a linked role. */
  export type RoleConnectionMetadata =
    Payload.Body<RESTPutAPIApplicationRoleConnectionMetadataJSONBody>[number];
}

/** Discord application associated with the bot. */
export class Application extends BaseSnowflake<APIApplication> {
  get commands(): ApplicationCommandManager {
    return this['~keep']('commands', new ApplicationCommandManager(this));
  }
  get emojis(): ApplicationEmojiManager {
    return this['~keep']('emojis', new ApplicationEmojiManager(this));
  }
  get entitlements(): EntitlementManager {
    return this['~keep']('entitlements', new EntitlementManager(this));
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

  /** Fetches the application's products. */
  async fetchProducts() {
    const products = await this.client.api.monetization.getSKUs(this.id);
    return new Collection(products.map((data) => [data.id, new Product(this.client, data)]));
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

  /** Replaces all linked role requirements with up to five metadata records. */
  async setRoleConnectionMetadata(records: readonly Application.RoleConnectionMetadata[]) {
    const body = records.map((record) => Payload.write(record));
    const data = await this.client.api.roleConnections.updateMetadataRecords(this.id, body);
    return Payload.read(data);
  }

  /**
   * Returns the guild's command manager. Guild commands are registered separately from global
   * commands.
   */
  commandsIn(guild: Guild.Resolvable) {
    return new ApplicationCommandManager(this, Base['~resolveId'](guild));
  }
}
