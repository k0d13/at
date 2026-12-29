import { Collection } from '@discordjs/collection';
import { API } from '@discordjs/core/http-only';
import { DefaultRestOptions, REST } from '@discordjs/rest';
import type {
  RESTGetAPICurrentUserGuildsQuery,
  RESTPatchAPICurrentUserJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { ChannelManager } from '#/managers/channel-manager.js';
import { GuildManager } from '#/managers/guild-manager.js';
import { UserManager } from '#/managers/user-manager.js';
import { Application } from '#/structures/application.js';
import { Invite } from '#/structures/invite.js';
import { SoundboardSound } from '#/structures/soundboard-sound.js';
import { Sticker } from '#/structures/sticker.js';
import { Webhook } from '#/structures/webhook.js';
import { EventEmitter } from '#/utils/event-emitter.js';
import { Payload } from '#/utils/payload.js';
import { Env } from './env.js';
import type { Plugin } from './plugin.js';

export namespace Client {
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = 'token' | Plugin.EnvOf<Plugins>;

  // The most of each to keep, and none unless asked. Roles, members and voice states are per guild
  export interface CacheLimits {
    guilds?: number;
    channels?: number;
    roles?: number;
    members?: number;
    voiceStates?: number;
    users?: number;
  }

  export type GuildsOptions = Omit<RESTGetAPICurrentUserGuildsQuery, 'with_counts'>;
  export type EditMeOptions = Payload.Body<RESTPatchAPICurrentUserJSONBody>;

  export interface Options<Plugins extends readonly Plugin<any, any>[] = []> {
    env: Env.Variables<EnvOf<Plugins>>;
    plugins?: Plugins;
    cache?: CacheLimits;
  }
}

export class Client<const Plugins extends readonly Plugin<any, any>[] = []> extends EventEmitter<
  Plugin.EventsOf<Plugins>
> {
  readonly env: Env<Client.EnvOf<Plugins>>;
  readonly rest: REST;
  readonly api: API;
  readonly guilds: GuildManager;
  readonly channels: ChannelManager;
  readonly users: UserManager;
  readonly plugins: readonly Plugin<any, any>[];
  readonly '~limits': Client.CacheLimits;
  #requests = 0;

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
    this['~limits'] = options.cache ?? {};
    this.guilds = new GuildManager(this);
    this.channels = new ChannelManager(this);
    this.users = new UserManager(this);
    this.plugins = options.plugins ?? [];
    for (const plugin of this.plugins) plugin.setup(this);
  }

  // By its class, so plugins can be made in the options and still be reached
  plugin<Kind extends Plugins[number]>(type: new (...args: any[]) => Kind): Kind {
    const plugin = this.plugins.find((plugin) => plugin instanceof type);
    if (!plugin) throw new Error(`This client has no ${type.name} plugin`);
    return plugin as Kind;
  }

  async fetchApplication() {
    return new Application(this, await this.api.applications.getCurrent());
  }
  // The client's own user
  async fetchMe() {
    return this.users['~add'](await this.api.users.getCurrent());
  }
  // Images are data URIs, such as data:image/png;base64,...
  async editMe(options: Client.EditMeOptions) {
    const body = Payload.write<RESTPatchAPICurrentUserJSONBody>(options);
    return this.users['~add'](await this.api.users.edit(body));
  }
  // The ones it is in, up to 200 at a time, by id
  async fetchGuilds(options: Client.GuildsOptions = {}) {
    const guilds = await this.api.users.getGuilds(options);
    return new Collection(guilds.map((data) => [data.id, this.guilds['~get'](data)]));
  }
  async fetchInvite(code: string) {
    return new Invite(this, await this.api.invites.get(code, { with_counts: true }));
  }
  async fetchSticker(id: Snowflake) {
    return new Sticker(this, await this.api.stickers.get(id));
  }
  // The ones everyone has
  async fetchSoundboardSounds() {
    const sounds = await this.api.soundboardSounds.getSoundboardDefaultSounds();
    return new Collection(sounds.map((data) => [data.sound_id, new SoundboardSound(this, data)]));
  }
  // With its token, this works for any webhook. Without, the client needs to manage it
  async fetchWebhook(id: Snowflake, token?: string) {
    return new Webhook(this, await this.api.webhooks.get(id, { token }));
  }

  #sweep() {
    const oldest = Date.now() - this.rest.options.hashLifetime;
    this.rest.hashes.sweep(({ lastAccess }) => lastAccess !== -1 && lastAccess < oldest);
    this.rest.handlers.sweep((handler) => handler.inactive);
  }
}
