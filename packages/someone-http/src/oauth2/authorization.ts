import type { Client } from 'atsomeone';
import type {
  APIApplicationRoleConnection,
  OAuth2Scopes,
  RESTPostOAuth2AccessTokenResult,
} from 'discord-api-types/v10';
import { OAuth2 } from './oauth2.js';

export namespace Authorization {
  /**
   * Serialised OAuth2 credentials for later use. Store securely because these tokens grant access
   * on the user's behalf.
   */
  export interface Tokens {
    accessToken: string;
    refreshToken: string;
    /** Access token expiry in milliseconds since the Unix epoch. */
    expiresAt: number;
    /** OAuth2 scopes granted by the user. */
    scopes: readonly OAuth2Scopes[];
  }

  /** Value for a linked role requirement. Dates and booleans are converted to Discord's format. */
  export type RoleConnectionValue = string | number | boolean | Date;

  /** User data on the linked service that Discord evaluates for role eligibility. */
  export interface RoleConnection {
    /** Service name displayed on the user's profile. */
    platformName?: string | undefined;
    /** Username on the linked service. */
    platformUsername?: string | undefined;
    /** User values keyed by the application's registered role connection metadata. */
    metadata?: Readonly<Record<string, RoleConnectionValue | undefined>> | undefined;
  }
}

/**
 * OAuth2 access granted by a user. Requires a client with the `OAuth2` plugin, which holds the
 * client ID and secret.
 *
 * @example
 * ```ts
 * const authorization = new Authorization(client, await db.get(userId));
 * if (authorization.expired) {
 *   await authorization.refresh();
 *   await db.set(userId, authorization.toJSON());
 * }
 *
 * await authorization.setRoleConnection({ metadata: { cookies: 12 } });
 * ```
 */
export class Authorization {
  readonly client: Client;

  /**
   * Discord API access on behalf of the user, limited to the granted scopes. Uses snake_case
   * fields.
   */
  readonly api: Client['api'];
  // Keep tokens private so logging the authorisation cannot expose them
  #tokens: Authorization.Tokens;

  constructor(client: Client, tokens: Authorization.Tokens) {
    this.client = client;
    this.#tokens = tokens;
    // Isolate OAuth credentials from the client's bot token
    this.api = client['~userApi'](tokens.accessToken);
  }

  get scopes() {
    return this.#tokens.scopes;
  }

  get expiresAt() {
    return new Date(this.#tokens.expiresAt);
  }

  /** Whether the access token needs to be refreshed before use. */
  get expired() {
    return this.#tokens.expiresAt <= Date.now();
  }

  /** Returns the current credentials for secure storage. */
  toJSON(): Authorization.Tokens {
    return { ...this.#tokens };
  }

  /**
   * Refreshes the tokens. Persist the updated credentials because the previous tokens may stop
   * working.
   */
  async refresh() {
    const data = await this.client.api.oauth2.refreshToken({
      grant_type: 'refresh_token',
      refresh_token: this.#tokens.refreshToken,
      ...this.client.plugin(OAuth2)['~credentials'],
    });
    this.#tokens = Authorization.#read(data);
    this.api.rest.setToken(this.#tokens.accessToken);
    return this;
  }

  /** Revokes the user's tokens for this application. */
  async revoke() {
    const { client_id: id, client_secret: secret } = this.client.plugin(OAuth2)['~credentials'];
    await this.client.api.oauth2.revokeToken(id, secret, { token: this.#tokens.refreshToken });
  }

  /** Fetches the authorising user. Requires the `identify` scope. */
  async fetchUser() {
    return this.client.users['~cache'].add(await this.api.users.getCurrent());
  }

  /** Fetches the user's linked role data. Requires the `role_connections.write` scope. */
  async fetchRoleConnection() {
    const { client_id: id } = this.client.plugin(OAuth2)['~credentials'];
    return this.#readConnection(await this.api.users.getApplicationRoleConnection(id));
  }

  /**
   * Updates the user's linked role data for Discord to evaluate. Requires the
   * `role_connections.write` scope.
   */
  async setRoleConnection(connection: Authorization.RoleConnection) {
    const { client_id: id } = this.client.plugin(OAuth2)['~credentials'];
    // Preserve metadata keys exactly as registered with the application
    const metadata = Object.entries(connection.metadata ?? {}).map(([key, value]) => {
      if (value instanceof Date) return [key, value.toISOString()];
      return [key, typeof value === 'boolean' ? Number(value) : value];
    });

    const data = await this.api.users.updateApplicationRoleConnection(id, {
      platform_name: connection.platformName,
      platform_username: connection.platformUsername,
      metadata: connection.metadata && Object.fromEntries(metadata),
    });
    return this.#readConnection(data);
  }

  /** Removes the user's role connection. Requires the `role_connections.write` scope. */
  async deleteRoleConnection() {
    const { client_id: id } = this.client.plugin(OAuth2)['~credentials'];
    await this.api.users.deleteApplicationRoleConnection(id);
  }

  #readConnection(data: APIApplicationRoleConnection) {
    return {
      platformName: data.platform_name ?? undefined,
      platformUsername: data.platform_username ?? undefined,
      metadata: data.metadata ?? {},
    };
  }

  /**
   * Exchanges an OAuth2 callback code for user credentials.
   *
   * @param redirectUri Redirect URI used in the original authorisation request.
   */
  static async exchange(client: Client, code: string, redirectUri: string) {
    const data = await client.api.oauth2.tokenExchange({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      ...client.plugin(OAuth2)['~credentials'],
    });
    return new Authorization(client, this.#read(data));
  }

  static #read(data: RESTPostOAuth2AccessTokenResult): Authorization.Tokens {
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + data.expires_in * 1000,
      scopes: data.scope.split(' ') as OAuth2Scopes[],
    };
  }
}
