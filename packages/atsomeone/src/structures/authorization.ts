import { API } from '@discordjs/core/http-only';
import { REST } from '@discordjs/rest';
import type {
  APIApplicationRoleConnection,
  OAuth2Scopes,
  RESTPostOAuth2AccessTokenResult,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { Env } from '#/client/env.js';

export namespace Authorization {
  /** What to keep, to act for the user again later. Anyone with these can too. */
  export interface Tokens {
    accessToken: string;
    refreshToken: string;
    /** When `accessToken` stops working, in milliseconds */
    expiresAt: number;
    /** What the user agreed to */
    scopes: readonly OAuth2Scopes[];
  }

  /** What a linked role can check. Dates and booleans are sent how Discord wants them. */
  export type RoleConnectionValue = string | number | boolean | Date;

  /** What Discord knows of a user on your platform, for linked roles. */
  export interface RoleConnection {
    /** What the platform is called, shown on the user's profile */
    platformName?: string | undefined;
    /** What the user is called there */
    platformUsername?: string | undefined;
    /** A value for each `key` of the application's role connection metadata */
    metadata?: Readonly<Record<string, RoleConnectionValue | undefined>> | undefined;
  }
}

/**
 * What a user lets the application do for them, from logging in with OAuth2.
 *
 * Needs `clientId` and `clientSecret` in the client's `env`, which the `OAuth2` plugin of
 * `@atsomeone/http` asks for.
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

  /** Discord's API as the user, for what they agreed to. It takes Discord's own names. */
  readonly api: API;
  readonly #rest: REST;
  // Private, so logging this does not print them
  #tokens: Authorization.Tokens;

  constructor(client: Client, tokens: Authorization.Tokens) {
    this.client = client;
    this.#tokens = tokens;
    // Its own, as the client's has the bot's token. It is soon thrown away, so it needs no sweeping
    this.#rest = new REST({
      version: '10',
      authPrefix: 'Bearer',
      hashSweepInterval: 0,
      handlerSweepInterval: 0,
    }).setToken(tokens.accessToken);
    this.api = new API(this.#rest);
  }

  get scopes() {
    return this.#tokens.scopes;
  }

  get expiresAt() {
    return new Date(this.#tokens.expiresAt);
  }

  /** Whether it has to be refreshed before it is used. */
  get expired() {
    return this.#tokens.expiresAt <= Date.now();
  }

  /** Get the tokens, to keep somewhere safe. */
  toJSON(): Authorization.Tokens {
    return { ...this.#tokens };
  }

  /** Get new tokens. Keep them, as the ones from before may stop working. */
  async refresh() {
    const data = await this.client.api.oauth2.refreshToken({
      grant_type: 'refresh_token',
      refresh_token: this.#tokens.refreshToken,
      ...Authorization.#credentials(this.client),
    });
    this.#tokens = Authorization.#read(data);
    this.#rest.setToken(this.#tokens.accessToken);
    return this;
  }

  /** Give up every token of the user, as if they had never logged in. */
  async revoke() {
    const { client_id: id, client_secret: secret } = Authorization.#credentials(this.client);
    await this.client.api.oauth2.revokeToken(id, secret, { token: this.#tokens.refreshToken });
  }

  /** Fetch who it is for. Needs the `identify` scope. */
  async fetchUser() {
    return this.client.users['~add'](await this.api.users.getCurrent());
  }

  /** Fetch what linked roles know of the user. Needs the `role_connections.write` scope. */
  async fetchRoleConnection() {
    const { client_id: id } = Authorization.#credentials(this.client);
    return this.#readConnection(await this.api.users.getApplicationRoleConnection(id));
  }

  /**
   * Set what linked roles know of the user, which decides the roles they can have.
   *
   * Needs the `role_connections.write` scope.
   */
  async setRoleConnection(connection: Authorization.RoleConnection) {
    const { client_id: id } = Authorization.#credentials(this.client);
    // Keys are kept as they are, as they have to match the ones of the application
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

  /** Delete what linked roles know of the user. Needs the `role_connections.write` scope. */
  async deleteRoleConnection() {
    const { client_id: id } = Authorization.#credentials(this.client);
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
   * Turn the code Discord sends someone back with into an authorization.
   *
   * @param redirectUri The one they were sent to Discord with
   */
  static async exchange(client: Client, code: string, redirectUri: string) {
    const data = await client.api.oauth2.tokenExchange({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      ...this.#credentials(client),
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

  // Any client is taken, as one from an interaction does not say which variables it has
  static #credentials(client: Client) {
    const env: Env<string> = client.env;
    return { client_id: env.get('clientId', true), client_secret: env.get('clientSecret', true) };
  }
}
