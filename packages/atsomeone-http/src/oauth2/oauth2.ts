import { Authorization, type Client, Plugin, type User } from 'atsomeone';
import { OAuth2Scopes } from 'discord-api-types/v10';

const Events = {
  /** Someone logged in, and agreed to what was asked */
  Authorize: 'OAUTH2_AUTHORIZE',
} as const;

export namespace OAuth2 {
  /** What listeners get when someone logs in. */
  export type Events = {
    [Events.Authorize]: [user: User, authorization: Authorization];
  };

  /** What logging in is like. */
  export interface Options {
    /** The only path to take requests from, such as `/login`. Any, unless given */
    path?: `/${string}`;
    /** What to ask for, as well as who they are */
    scopes?: readonly OAuth2Scopes[];
    /** Where they end up after, whether they agreed or not. Discord itself, unless given */
    redirect?: string;
  }
}

/**
 * Has people log in with Discord, such as for linked roles.
 *
 * People log in at its address, and Discord sends them back to the same one. That goes in the developer portal, as a redirect and as the Linked Roles Verification URL.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token, clientId, clientSecret },
 *   plugins: [new OAuth2({ scopes: [OAuth2Scopes.RoleConnectionsWrite] })],
 * });
 *
 * client.on(OAuth2.Events.Authorize, async (user, authorization) => {
 *   await db.set(user.id, authorization.toJSON());
 * });
 *
 * return client.plugin(OAuth2).handle(request);
 * ```
 */
export class OAuth2 extends Plugin<OAuth2.Events, 'clientId' | 'clientSecret'> {
  /** The events this adds to a client, for `client.on`. */
  static readonly Events = Events;

  readonly #options: OAuth2.Options;
  #client?: Client<readonly Plugin<OAuth2.Events, 'clientId' | 'clientSecret'>[]>;

  constructor(options: OAuth2.Options = {}) {
    super();
    this.#options = options;
  }

  setup(client: Client<readonly Plugin<OAuth2.Events, 'clientId' | 'clientSecret'>[]>) {
    this.#client = client;
  }

  override accepts(_data: object, request: Request) {
    const { path = new URL(request.url).pathname } = this.#options;
    return request.method === 'GET' && new URL(request.url).pathname === path;
  }

  /**
   * Send someone to Discord to log in, or take them back from it.
   *
   * @throws If a listener does, or Discord does not take the code they came back with
   */
  override async handle(request: Request): Promise<Response> {
    if (!this.#client) throw new Error('Add this plugin to a client before handling requests');

    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!state) return this.#start(this.#client, request);

    // Without this, someone could be sent a link that logs them in as another user
    if (state !== this.#readCookie(request)) return new Response(null, { status: 400 });

    if (code) {
      const redirectUri = this.#redirectUri(request);
      const authorization = await Authorization.exchange(this.#client, code, redirectUri);
      const user = await authorization.fetchUser();
      await this.#client.emit(Events.Authorize, user, authorization);
    }

    const { redirect = 'https://discord.com/channels/@me' } = this.#options;
    return this.#redirect(request, redirect, '', 0);
  }

  #start(
    client: Client<readonly Plugin<OAuth2.Events, 'clientId' | 'clientSecret'>[]>,
    request: Request,
  ) {
    const state = crypto.randomUUID();
    const scopes = new Set([OAuth2Scopes.Identify, ...(this.#options.scopes ?? [])]);
    const url = client.api.oauth2.generateAuthorizationURL({
      response_type: 'code',
      client_id: client.env.get('clientId', true),
      scope: [...scopes].join(' '),
      redirect_uri: this.#redirectUri(request),
      state,
    });

    return this.#redirect(request, url, state, 600);
  }

  // Lax, as Strict would leave it out when they come back from Discord
  #redirect(request: Request, location: string, state: string, maxAge: number) {
    const { pathname } = new URL(this.#redirectUri(request));
    const cookie = `oauth2_state=${state}; Path=${pathname}; Max-Age=${maxAge}`;
    const headers = { location, 'set-cookie': `${cookie}; HttpOnly; Secure; SameSite=Lax` };
    return new Response(null, { status: 302, headers });
  }

  #readCookie(request: Request) {
    return request.headers.get('cookie')?.match(/(?:^|; )oauth2_state=([^;]+)/)?.[1];
  }

  // Discord only takes ones from the developer portal, so it does not matter who says what it is
  #redirectUri(request: Request) {
    const url = new URL(request.url);
    // Behind a proxy or tunnel, the request here is not the one they made
    const protocol = request.headers.get('x-forwarded-proto');
    if (protocol) url.protocol = protocol;
    // The way an address with no path is usually written, as Discord needs it to be the same
    return url.origin + (url.pathname === '/' ? '' : url.pathname);
  }
}
