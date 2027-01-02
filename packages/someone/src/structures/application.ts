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
import { ApplicationFlagsBitField } from '#/utils/bit-fields/application-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import type { Guild } from './guild.js';
import { SKU } from './sku.js';
import { Team } from './team.js';

export namespace Application {
  /** Editable application properties. Supply images as their contents or data URIs. */
  export type EditOptions = Payload.Body<
    RESTPatchCurrentApplicationJSONBody,
    'icon' | 'coverImage'
  >;

  /** A requirement that guild admins can apply to a linked role. */
  export type RoleConnectionMetadata =
    Payload.Body<RESTPutAPIApplicationRoleConnectionMetadataJSONBody>[number];
}

/** Discord application associated with the bot. */
export class Application extends BaseSnowflake<APIApplication> {
  get commands(): ApplicationCommandManager {
    return this[' keep']('commands', new ApplicationCommandManager(this));
  }
  get emojis(): ApplicationEmojiManager {
    return this[' keep']('emojis', new ApplicationEmojiManager(this));
  }
  get entitlements(): EntitlementManager {
    return this[' keep']('entitlements', new EntitlementManager(this));
  }

  override toString() {
    return this.name;
  }

  get name() {
    return this[' data'].name;
  }
  get icon() {
    return this[' data'].icon ?? undefined;
  }

  /** Returns the application icon URL, if available. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].icon;
    return hash ? this.client.rest.cdn.appIcon(this.id, hash, options) : undefined;
  }

  get coverImage() {
    return this[' data'].cover_image;
  }

  /** Returns the cover image URL, if available. */
  coverImageUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].cover_image;
    return hash ? this.client.rest.cdn.appIcon(this.id, hash, options) : undefined;
  }

  get description() {
    return this[' data'].description;
  }

  get tags() {
    return this[' data'].tags ?? [];
  }

  /** Application flags, including the privileged intents it can use. */
  get flags() {
    // The older number never includes flags past its 31st bit
    const { flags, flags_new } = this[' data'];
    return new ApplicationFlagsBitField(flags_new ? BigInt(flags_new) : flags);
  }

  /** Bot account associated with this application, when supplied by Discord. */
  get bot() {
    const { bot } = this[' data'];
    return bot && this.client.users[' get'](bot);
  }

  /** Owner of the application. For a team's application, use `team` instead. */
  get owner() {
    const { owner } = this[' data'];
    return owner && this.client.users[' get'](owner);
  }

  /** Team that owns the application, if any. */
  get team() {
    const { team } = this[' data'];
    return team ? new Team(this.client, team) : undefined;
  }

  /** Guild linked to the application, such as its support server. */
  get guild() {
    const id = this[' data'].guild_id;
    return id ? this.client.guilds[' get']({ id }) : undefined;
  }

  /** RPC origins registered with Discord. */
  get rpcOrigins() {
    return this[' data'].rpc_origins;
  }

  /** Primary SKU for a game sold on Discord. */
  get primarySkuId() {
    return this[' data'].primary_sku_id;
  }

  /** Store page slug for a game sold on Discord. */
  get slug() {
    return this[' data'].slug;
  }

  /** Whether anyone can install the application, rather than only its owner. */
  get botPublic() {
    return this[' data'].bot_public;
  }

  /** Whether installing the bot requires the full OAuth2 code grant. */
  get botRequiresCodeGrant() {
    return this[' data'].bot_require_code_grant;
  }

  /** Scopes and permissions of the default install link, if enabled. */
  get installParams() {
    return Payload.read(this[' data'].install_params);
  }

  /** Default scopes and permissions for each supported installation type. */
  get integrationTypesConfig() {
    return Payload.read(this[' data'].integration_types_config);
  }
  get customInstallUrl() {
    return this[' data'].custom_install_url;
  }
  get termsOfServiceUrl() {
    return this[' data'].terms_of_service_url;
  }
  get privacyPolicyUrl() {
    return this[' data'].privacy_policy_url;
  }

  /** Interactions go to this HTTP endpoint instead of the gateway while the URL is set. */
  get interactionsEndpointUrl() {
    return this[' data'].interactions_endpoint_url ?? undefined;
  }

  /** Hex-encoded public key that verifies interactions and webhook events sent over HTTP. */
  get verifyKey() {
    return this[' data'].verify_key;
  }

  /** URLs that OAuth2 can send users back to. */
  get redirectUris() {
    return this[' data'].redirect_uris ?? [];
  }

  /** Page where users connect their account for linked roles, if set. */
  get roleConnectionsVerificationUrl() {
    return this[' data'].role_connections_verification_url ?? undefined;
  }

  /** HTTP endpoint that receives webhook events, if set. */
  get eventWebhooksUrl() {
    return this[' data'].event_webhooks_url ?? undefined;
  }

  /** Whether webhook events are on. Discord turns them off if the endpoint keeps failing. */
  get eventWebhooksStatus() {
    return this[' data'].event_webhooks_status;
  }

  /** Webhook events that the application subscribes to. */
  get eventWebhooksTypes() {
    return this[' data'].event_webhooks_types ?? [];
  }

  /** Approximate number of guilds that have installed the application. */
  get guildCount() {
    return this[' data'].approximate_guild_count;
  }

  /** Approximate number of users who have installed the application to their account. */
  get userInstallCount() {
    return this[' data'].approximate_user_install_count;
  }

  /** Approximate number of users who have authorised the application through OAuth2. */
  get userAuthorizationCount() {
    return this[' data'].approximate_user_authorization_count;
  }

  /** Fetches the latest application data. */
  async fetch() {
    const data = await this.client.api.applications.getCurrent();
    this[' patch'](data);
    return this;
  }

  /** Fetches the application's SKUs. */
  async fetchSKUs() {
    const skus = await this.client.api.monetization.getSKUs(this.id);
    return new Collection(skus.map((data) => [data.id, new SKU(this.client, data)]));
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
    return this[' copy']()[' patch'](await this.client.api.applications.editCurrent(body));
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
    return new ApplicationCommandManager(this, Base[' resolveId'](guild));
  }
}
