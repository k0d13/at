import { Authorization, type Client, Plugin, type User } from 'atsomeone';
import { OAuth2Scopes } from 'discord-api-types/v10';

const Events = {
  /** The user approved the requested scopes. */
  Authorize: 'OAUTH2_AUTHORIZE',
} as const;

export namespace OAuth2 {
  /** User and authorisation passed to the sign-in listener. */
  export type Events = {
    [Events.Authorize]: [user: User, authorization: Authorization];
  };

  /** OAuth2 sign-in and redirect options. */
  export interface Options {
    /** Sign-in and callback path, such as `/login`. Defaults to all paths. */
    path?: `/${string}`;
    /** Additional OAuth2 scopes. The plugin always requests `identify`. */
    scopes?: readonly OAuth2Scopes[];
    /** Destination after approval or denial. Defaults to Discord. */
    redirect?: string;
  }
}

/**
 * Handles Discord sign-in and emits `Authorize` after approval.
 *
 * Register the sign-in URL as the OAuth2 redirect in the developer portal. For linked roles, use
 * the same URL as the Linked Roles Verification URL.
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
 * return client.handle(request, ctx);
 * ```
 */
export class OAuth2 extends Plugin<OAuth2.Events, 'clientId' | 'clientSecret'> {
  /** Event names available to `client.on` through this plugin. */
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
   * Starts Discord sign-in or handles its callback.
   *
   * @throws If an authorisation listener throws or Discord rejects the authorisation code.
   */
  override async handle(request: Request): Promise<Response> {
    if (!this.#client) throw new Error('Add OAuth2 to a client before handling requests');

    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!state) return this.#start(this.#client, request);

    // Bind the callback to the browser that started the login to prevent login CSRF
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

  // SameSite=Lax sends the cookie on Discord's redirect back to the app
  #redirect(request: Request, location: string, state: string, maxAge: number) {
    const { pathname } = new URL(this.#redirectUri(request));
    const cookie = `oauth2_state=${state}; Path=${pathname}; Max-Age=${maxAge}`;
    const headers = { location, 'set-cookie': `${cookie}; HttpOnly; Secure; SameSite=Lax` };
    return new Response(null, { status: 302, headers });
  }

  #readCookie(request: Request) {
    return request.headers.get('cookie')?.match(/(?:^|; )oauth2_state=([^;]+)/)?.[1];
  }

  // Discord checks the redirect URI against the application's registered URLs
  #redirectUri(request: Request) {
    const url = new URL(request.url);
    // Recover the public protocol when a proxy or tunnel terminates TLS
    const protocol = request.headers.get('x-forwarded-proto');
    if (protocol) url.protocol = protocol;
    // Match the registered origin exactly by omitting the trailing slash at the root
    return url.origin + (url.pathname === '/' ? '' : url.pathname);
  }
}
