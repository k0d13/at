import { type Client, DetachedPluginError, type EventEmitter, Plugin } from 'atsomeone';

export namespace HttpPlugin {
  /** HTTP endpoint configuration. */
  export interface Options {
    /** Request path to match, such as `/discord`. Defaults to all paths. */
    path?: `/${string}`;
  }
}

/** Verifies Discord's signature on incoming HTTP requests. Rejects invalid and old signatures. */
export abstract class HttpPlugin<Events extends EventEmitter.Events> extends Plugin<
  Events,
  'publicKey'
> {
  // Discord retries webhook events for up to ten minutes, possibly with their first timestamp
  static readonly #maxAge = 15 * 60_000;

  readonly #options: HttpPlugin.Options;
  #client?: Client<readonly Plugin<Events, 'publicKey'>[]>;
  #key?: Promise<CryptoKey>;

  constructor(options: HttpPlugin.Options = {}) {
    super();
    this.#options = options;
  }

  setup(client: Client<readonly Plugin<Events, 'publicKey'>[]>) {
    this.#client = client;
  }

  override accepts(data: object, request: Request) {
    const { path = new URL(request.url).pathname } = this.#options;
    return new URL(request.url).pathname === path && this.recognises(data);
  }

  override async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    if (!this.#client) throw new DetachedPluginError({ plugin: this.constructor.name });

    const body = await request.text();
    if (!(await this.#verify(this.#client, request.headers, body)))
      return new Response(null, { status: 401 });

    return this.receive(this.#client, JSON.parse(body), context);
  }

  protected abstract recognises(data: object): boolean;

  protected abstract receive(
    client: Client<readonly Plugin<Events, 'publicKey'>[]>,
    data: unknown,
    context: Plugin.RequestContext,
  ): Promise<Response>;

  async #verify(
    client: Client<readonly Plugin<Events, 'publicKey'>[]>,
    headers: Headers,
    body: string,
  ) {
    const signature = headers.get('x-signature-ed25519');
    const timestamp = headers.get('x-signature-timestamp');
    if (!signature || !timestamp) return false;

    // Limit how long a captured request can be replayed. Discord's timestamp is in seconds
    const age = Math.abs(Date.now() - Number(timestamp) * 1000);
    if (!(age < HttpPlugin.#maxAge)) return false;

    this.#key ??= crypto.subtle.importKey(
      'raw',
      this.#bytes(client.env.get('publicKey', true)),
      'Ed25519',
      false,
      ['verify'],
    );

    const key = await this.#key;
    const signed = new TextEncoder().encode(timestamp + body);
    // Some runtimes throw when the signature length is invalid
    return crypto.subtle.verify('Ed25519', key, this.#bytes(signature), signed).catch(() => false);
  }

  #bytes(hex: string) {
    return Uint8Array.from(hex.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16));
  }
}
