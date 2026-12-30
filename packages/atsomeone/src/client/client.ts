import { Collection } from '@discordjs/collection';
import { API } from '@discordjs/core/http-only';
import { DefaultRestOptions, REST } from '@discordjs/rest';
import type { APIUser, RESTGetAPICurrentUserGuildsQuery, Snowflake } from 'discord-api-types/v10';
import { ChannelManager } from '#/managers/channel-manager.js';
import { GuildManager } from '#/managers/guild-manager.js';
import { MessageManager } from '#/managers/message-manager.js';
import { UserManager } from '#/managers/user-manager.js';
import { Application } from '#/structures/application.js';
import { ClientUser, PartialClientUser } from '#/structures/client-user.js';
import { GuildTemplate } from '#/structures/guild-template.js';
import { Invite } from '#/structures/invite.js';
import { SoundboardSound } from '#/structures/soundboard-sound.js';
import { StickerPack } from '#/structures/sticker-pack.js';
import { Sticker } from '#/structures/sticker.js';
import { Webhook } from '#/structures/webhook.js';
import { EventEmitter } from '#/utils/event-emitter.js';
import { Payload } from '#/utils/payload.js';
import { Env } from './env.js';
import type { Plugin } from './plugin.js';

export namespace Client {
  /** The env variables a client with these plugins needs. */
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = 'token' | Plugin.EnvOf<Plugins>;

  /**
   * The most of each to keep in the cache. Nothing is cached unless asked.
   *
   * Roles, members and voice states are kept per guild, on the guild, so they need `guilds` too.
   */
  export interface CacheLimits {
    /** The most guilds to keep */
    guilds?: number;
    /** The most channels to keep */
    channels?: number;
    /** The most messages to keep, in every channel together */
    messages?: number;
    /** The most roles to keep in each guild */
    roles?: number;
    /** The most members to keep in each guild */
    members?: number;
    /** The most voice states to keep in each guild */
    voiceStates?: number;
    /** The most users to keep */
    users?: number;
  }

  /** Which of the client's guilds to fetch. */
  export type GuildsOptions = Omit<RESTGetAPICurrentUserGuildsQuery, 'with_counts'>;

  /** What a client is made with. */
  export interface Options<Plugins extends readonly Plugin<any, any>[] = []> {
    /** The token, and whatever else the plugins need */
    env: Env.Variables<EnvOf<Plugins>>;
    /** Where events come from, and other additions to the client */
    plugins?: Plugins;
    /** What to keep between events, which is nothing without it */
    cache?: CacheLimits;
  }
}

/**
 * The connection to Discord's REST API, which gets events from its plugins.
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

  /** For what `atsomeone` does not cover. It takes Discord's own names. */
  readonly api: API;
  readonly guilds: GuildManager;
  readonly channels: ChannelManager;
  readonly messages: MessageManager;
  readonly users: UserManager;
  readonly plugins: readonly Plugin<any, any>[];
  readonly '~limits': Client.CacheLimits;
  #requests = 0;
  #user?: ClientUser | PartialClientUser;

  /**
   * @throws If `env.token` is missing, a plugin cannot be set up, or the cache is for something in
   *   guilds but not for guilds
   */
  constructor(options: Client.Options<Plugins>) {
    super();
    this.env = new Env(options.env);
    this.rest = new REST({
      version: '10',
      // These are timers, which Workers refuses to start outside a request. #sweep does their job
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
    this.messages = new MessageManager(this);
    this.users = new UserManager(this);
    this.plugins = options.plugins ?? [];
    for (const plugin of this.plugins) plugin.setup(this);
  }

  // These are kept on their guild, so would be lost with it
  static #check(limits: Client.CacheLimits) {
    const { guilds = 0, roles = 0, members = 0, voiceStates = 0 } = limits;
    if (guilds <= 0 && Math.max(roles, members, voiceStates) > 0)
      throw new Error('Caching roles, members or voice states needs guilds to be cached too');

    return limits;
  }

  /**
   * The client's own user, which is partial until the gateway is ready or it is fetched.
   *
   * @throws If the token is not one, as that is where the id is from
   */
  get user(): ClientUser | PartialClientUser {
    // Not made with the client, so that one with a made up token still works
    this.#user ??= new PartialClientUser(this, {
      id: atob(this.env.get('token', true).split('.', 1)[0]!),
    });
    return this.#user;
  }

  // Patched once it is whole, so that whoever holds it sees the change
  '~setUser'(data: APIUser) {
    this.users['~add'](data);
    const user = this.#user?.complete() ? this.#user['~patch'](data) : new ClientUser(this, data);
    this.#user = user;
    return user;
  }

  /**
   * Get the plugin of this class, for anything of its own that is not on the client.
   *
   * The client on a structure can have any plugin, as its type does not say which it was made with.
   *
   * @throws If the client has none
   */
  plugin<Kind extends (Plugins extends readonly [] ? Plugin<any, any> : Plugins[number])>(
    type: new (...args: any[]) => Kind,
  ): Kind {
    const plugin = this.plugins.find((plugin) => plugin instanceof type);
    if (!plugin) throw new Error(`This client has no ${type.name} plugin`);
    return plugin as Kind;
  }

  /**
   * Connect every plugin that keeps a connection open, such as the gateway.
   *
   * @throws If there is none, or one cannot connect
   */
  async connect() {
    const plugins = this.plugins.filter((plugin) => plugin.connect);
    if (!plugins.length) throw new Error('The client has no plugin to connect, such as Gateway');

    await Promise.all(plugins.map((plugin) => plugin.connect?.()));
  }

  /** Close what `connect` opened. */
  async destroy() {
    await Promise.all(this.plugins.map((plugin) => plugin.destroy?.()));
  }

  /**
   * Answer a request with the plugin that takes it, such as `Interactions`.
   *
   * @returns A 400 response if no plugin takes it, or it has a body that is not a JSON object
   * @throws If there is no plugin for requests, or the one that takes it throws
   */
  async handle(request: Request, context: Plugin.RequestContext): Promise<Response> {
    if (!this.plugins.some((plugin) => plugin.handle))
      throw new Error('The client has no plugin for requests, such as Interactions');

    const data = request.body
      ? await request
          .clone()
          .json()
          .catch(() => undefined)
      : {};
    if (typeof data !== 'object' || !data) return new Response(null, { status: 400 });

    // It checks who sent the request, so nothing here can be trusted yet
    const plugin = this.plugins.find(
      (plugin) => plugin.handle && (plugin.accepts?.(data, request) ?? true),
    );
    if (!plugin?.handle) return new Response(null, { status: 400 });

    return plugin.handle(request, context);
  }

  /** Fetch the client's application. */
  async fetchApplication() {
    return new Application(this, await this.api.applications.getCurrent());
  }

  /** Fetch the guilds the client is in, up to 200 at a time, by id. */
  async fetchGuilds(options: Client.GuildsOptions = {}) {
    const guilds = await this.api.users.getGuilds(options);
    return new Collection(guilds.map((data) => [data.id, this.guilds['~get'](data)]));
  }

  /** Fetch an invite by its code, with member counts. */
  async fetchInvite(code: string) {
    return new Invite(this, await this.api.invites.get(code, { with_counts: true }));
  }

  /** Fetch a guild template by its code. */
  async fetchTemplate(code: string) {
    return new GuildTemplate(this, await this.api.guilds.getTemplate(code));
  }

  /** Fetch a sticker by its id. */
  async fetchSticker(id: Snowflake) {
    return new Sticker(this, await this.api.stickers.get(id));
  }

  /** Fetch a pack of Discord's own stickers. */
  async fetchStickerPack(id: Snowflake) {
    return new StickerPack(this, await this.api.stickers.getStickerPack(id));
  }

  /** Fetch every pack of Discord's own stickers, by id. */
  async fetchStickerPacks() {
    const { sticker_packs: packs } = await this.api.stickers.getStickers();
    return new Collection(packs.map((data) => [data.id, new StickerPack(this, data)]));
  }

  /** Fetch the soundboard sounds everyone has, by id. */
  async fetchSoundboardSounds() {
    const sounds = await this.api.soundboardSounds.getSoundboardDefaultSounds();
    return new Collection(sounds.map((data) => [data.sound_id, new SoundboardSound(this, data)]));
  }

  /** Fetch the regions a voice channel can be set to. A guild may have more of its own. */
  async fetchVoiceRegions() {
    return Payload.read(await this.api.voice.getVoiceRegions());
  }

  /**
   * Fetch a webhook.
   *
   * With its token this works for any webhook. Without, the client needs permission to manage it.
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
