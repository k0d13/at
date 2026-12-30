import { Collection } from '@discordjs/collection';
import { API } from '@discordjs/core/http-only';
import { DefaultRestOptions, REST } from '@discordjs/rest';
import type { APIUser, Snowflake } from 'discord-api-types/v10';
import { ChannelManager } from '#/managers/channel-manager.js';
import { GuildManager } from '#/managers/guild-manager.js';
import { UserManager } from '#/managers/user-manager.js';
import { Application } from '#/structures/application.js';
import { ClientUser, PartialClientUser } from '#/structures/client-user.js';
import { GuildTemplate } from '#/structures/guild-template.js';
import { Invite } from '#/structures/invite.js';
import { Message } from '#/structures/message.js';
import { SoundboardSound } from '#/structures/soundboard-sound.js';
import { StickerPack } from '#/structures/sticker-pack.js';
import { Sticker } from '#/structures/sticker.js';
import { Webhook } from '#/structures/webhook.js';
import { Cache } from '#/utils/cache.js';
import { EventEmitter } from '#/utils/event-emitter.js';
import { Payload } from '#/utils/payload.js';
import { Env } from './env.js';
import type { Plugin } from './plugin.js';

export namespace Client {
  /** Environment variables required by the client and its plugins. */
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = 'token' | Plugin.EnvOf<Plugins>;

  /**
   * Opt-in cache limits by resource type. Roles, members, voice states and presences are cached per
   * guild and require `guilds` caching.
   */
  export interface CacheLimits {
    /** Maximum number of cached guilds. */
    guilds?: number;
    /** Maximum number of cached channels. */
    channels?: number;
    /** Maximum number of cached messages across all channels. */
    messages?: number;
    /** Maximum number of cached roles per guild. */
    roles?: number;
    /** Maximum number of cached members per guild. */
    members?: number;
    /** Maximum number of cached voice states per guild. */
    voiceStates?: number;
    /** Maximum number of cached presences per guild. Requires the `GuildPresences` intent. */
    presences?: number;
    /** Maximum number of cached users. */
    users?: number;
  }

  /** Client configuration. */
  export interface Options<Plugins extends readonly Plugin<any, any>[] = []> {
    /** Bot token and any credentials required by installed plugins. */
    env: Env.Variables<EnvOf<Plugins>>;
    /** Event sources and other extensions installed on the client. */
    plugins?: Plugins;
    /** Cache limits by resource type. Caching is disabled by default. */
    cache?: CacheLimits;
  }
}

/**
 * Sends authenticated Discord REST requests and receives events through installed plugins.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: process.env.DISCORD_TOKEN },
 *   plugins: [new Gateway({ intents: GatewayIntentBits.GuildMessages })],
 * });
 *
 * client.on(Gateway.Events.MessageCreate, (message) => {
 *   console.log(`${message.author.displayName}: ${message.content}`);
 * });
 *
 * await client.connect();
 * ```
 */
export class Client<const Plugins extends readonly Plugin<any, any>[] = []> extends EventEmitter<
  Plugin.EventsOf<Plugins>
> {
  readonly env: Env<Client.EnvOf<Plugins>>;
  readonly rest: REST;

  /**
   * Direct Discord API access for endpoints without a dedicated method. Uses Discord's snake_case
   * field names.
   */
  readonly api: API;
  readonly guilds: GuildManager;
  readonly channels: ChannelManager;
  readonly users: UserManager;
  readonly plugins: readonly Plugin<any, any>[];
  readonly '~limits': Client.CacheLimits;
  readonly '~messages': Cache<Message>;
  #requests = 0;
  #user?: ClientUser | PartialClientUser;

  /**
   * @throws If `env.token` is missing, plugin setup fails or a per-guild cache is enabled without
   *   `guilds`.
   */
  constructor(options: Client.Options<Plugins>) {
    super();
    this.env = new Env(options.env);
    this.rest = new REST({
      version: '10',
      // Workers cannot start timers outside a request. Sweep manually in #sweep
      hashSweepInterval: 0,
      handlerSweepInterval: 0,
      makeRequest: (...request) => {
        if (++this.#requests % 1000 === 0) this.#sweep();
        return DefaultRestOptions.makeRequest(...request);
      },
    }).setToken(this.env.get('token', true));
    this.api = new API(this.rest);
    this['~limits'] = Client.#check(options.cache ?? {});
    this.guilds = new GuildManager(this);
    this.channels = new ChannelManager(this);
    // Read through each channel's manager. Kept here so messages share one limit and stay cached
    // when their channel is not
    this['~messages'] = new Cache({
      limit: this['~limits'].messages,
      idOf: (data) => data.id,
      create: (data) => new Message(this, data),
      groupOf: (message) => message.channelId,
    });
    this.users = new UserManager(this);
    this.plugins = options.plugins ?? [];
    for (const plugin of this.plugins) plugin.setup(this);
  }

  // Roles, members, voice states and presences live on their guild and share its lifetime
  static #check(limits: Client.CacheLimits) {
    const { guilds = 0, roles = 0, members = 0, voiceStates = 0, presences = 0 } = limits;
    if (guilds <= 0 && Math.max(roles, members, voiceStates, presences) > 0)
      throw new Error('Caching roles, members, voice states or presences requires guild caching');

    return limits;
  }

  /**
   * Bot account. Only the ID is available until the gateway is ready or the user is fetched.
   *
   * @throws If the bot ID cannot be read from the token.
   */
  get user(): ClientUser | PartialClientUser {
    // Defer token decoding so clients with placeholder tokens can still be constructed
    this.#user ??= new PartialClientUser(this, {
      id: atob(this.env.get('token', true).split('.', 1)[0]!),
    });
    return this.#user;
  }

  // Patch the existing user so callers holding a reference see the full data
  '~setUser'(data: APIUser) {
    this.users['~cache'].add(data);
    const user = this.#user?.complete() ? this.#user['~patch'](data) : new ClientUser(this, data);
    this.#user = user;
    return user;
  }

  /**
   * Returns the installed instance of a plugin class. Useful when accessing the client through a
   * resource whose type omits the plugin list.
   *
   * @throws If the plugin is missing.
   */
  plugin<Kind extends (Plugins extends readonly [] ? Plugin<any, any> : Plugins[number])>(
    type: new (...args: any[]) => Kind,
  ): Kind {
    const plugin = this.plugins.find((plugin) => plugin instanceof type);
    if (!plugin) throw new Error(`The client has no ${type.name} plugin`);
    return plugin as Kind;
  }

  /**
   * Starts all connection-based plugins, including the gateway.
   *
   * @throws If no plugin supports connections or a plugin fails to connect.
   */
  async connect() {
    const plugins = this.plugins.filter((plugin) => plugin.connect);
    if (!plugins.length)
      throw new Error(
        'client.connect() requires a plugin that supports connections, such as Gateway',
      );

    await Promise.all(plugins.map((plugin) => plugin.connect?.()));
  }

  /** Stops the connections and background work started by `connect`. */
  async destroy() {
    await Promise.all(this.plugins.map((plugin) => plugin.destroy?.()));
  }

  /**
   * Routes an HTTP request to the first matching plugin.
   *
   * @returns The plugin response, or HTTP 400 for an unmatched request or invalid JSON object.
   * @throws If no HTTP handler is installed or the selected handler throws.
   */
  async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    if (!this.plugins.some((plugin) => plugin.handle))
      throw new Error('client.handle() requires an HTTP plugin, such as Interactions');

    const data = request.body
      ? await request
          .clone()
          .json()
          .catch(() => undefined)
      : {};
    if (typeof data !== 'object' || !data) return new Response(null, { status: 400 });

    // Treat the payload as untrusted until the selected plugin authenticates the request
    const plugin = this.plugins.find(
      (plugin) => plugin.handle && (plugin.accepts?.(data, request) ?? true),
    );
    if (!plugin?.handle) return new Response(null, { status: 400 });

    return plugin.handle(request, context);
  }

  /** Fetches the bot's application. */
  async fetchApplication() {
    return new Application(this, await this.api.applications.getCurrent());
  }

  /** Fetches an invite by code, including member counts. */
  async fetchInvite(code: string) {
    return new Invite(this, await this.api.invites.get(code, { with_counts: true }));
  }

  /** Fetches a guild template by code. */
  async fetchTemplate(code: string) {
    return new GuildTemplate(this, await this.api.guilds.getTemplate(code));
  }

  /** Fetches a sticker by ID. */
  async fetchSticker(id: Snowflake) {
    return new Sticker(this, await this.api.stickers.get(id));
  }

  /** Fetches a Discord sticker pack. */
  async fetchStickerPack(id: Snowflake) {
    return new StickerPack(this, await this.api.stickers.getStickerPack(id));
  }

  /** Fetches all Discord sticker packs, keyed by ID. */
  async fetchStickerPacks() {
    const { sticker_packs: packs } = await this.api.stickers.getStickers();
    return new Collection(packs.map((data) => [data.id, new StickerPack(this, data)]));
  }

  /** Fetches default soundboard sounds, keyed by ID. */
  async fetchSoundboardSounds() {
    const sounds = await this.api.soundboardSounds.getSoundboardDefaultSounds();
    return new Collection(sounds.map((data) => [data.sound_id, new SoundboardSound(this, data)]));
  }

  /** Fetches the available voice regions. Individual guilds may have additional regions. */
  async fetchVoiceRegions() {
    return Payload.read(await this.api.voice.getVoiceRegions());
  }

  /**
   * Fetches a webhook by ID. Without a webhook token, the bot needs permission to manage the
   * webhook.
   */
  async fetchWebhook(id: Snowflake, token?: string) {
    return new Webhook(this, await this.api.webhooks.get(id, { token }));
  }

  #sweep() {
    const oldest = Date.now() - this.rest.options.hashLifetime;
    this.rest.hashes.sweep(({ lastAccess }) => lastAccess !== -1 && lastAccess < oldest);
    this.rest.handlers.sweep((handler) => handler.inactive);
  }
}
