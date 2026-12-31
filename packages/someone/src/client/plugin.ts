import type { InternalRequest, ResponseLike } from '@discordjs/rest';
import type { EventEmitter } from '#/utils/event-emitter.js';
import { type Class, remix } from '#/utils/mixin.js';
import type { Client } from './client.js';

export namespace Plugin {
  /**
   * Host context for HTTP handlers. Pass background promises to `waitUntil` so work can continue
   * after a serverless response.
   */
  export interface RequestContext {
    waitUntil(work: Promise<unknown>): void;
  }

  /**
   * Discord API request passed to the `request` hook, before the bot token is added. `fullRoute` and
   * `body` can contain other secrets, such as webhook tokens.
   */
  export type ApiRequest = InternalRequest;

  /** Successful Discord API response. Its body can only be read once. */
  export type ApiResponse = Pick<Response, Exclude<keyof ResponseLike, 'body'>>;

  type Intersect<Union> = (Union extends unknown ? (value: Union) => void : never) extends (
    value: infer All,
  ) => void
    ? All
    : never;

  /** Combined event map for the installed plugins. */
  export type EventsOf<Plugins extends readonly Plugin<any, any>[]> =
    Intersect<Plugins[number]['~events']> extends infer Events extends EventEmitter.Events
      ? Events
      : {};

  /** Environment keys required by the installed plugins. */
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = Plugins[number]['~env'];
}

/** Extends the client with an event source or additional functionality. */
export abstract class Plugin<Events extends EventEmitter.Events = {}, Name extends string = never> {
  // Type-only declarations for the plugin's events and required environment variables
  declare readonly '~events': Events;
  declare readonly '~env': Name;

  /**
   * Replaces IDs, tokens, emoji and codes in a request's `fullRoute` with placeholders, such as
   * `/channels/:id/messages`. Use it to log a route or group requests by endpoint.
   */
  static maskRoute(route: string) {
    return route
      .replace(/\?.*/, '')
      .replaceAll('%40', '@')
      .replaceAll(/\d{17,20}/g, ':id')
      .replace(/^(\/(?:interactions|webhooks)\/:id)\/[^/]+/, '$1/:token')
      .replace(/\/reactions\/[^/]+/, '/reactions/:emoji')
      .replace(/\/(invites|templates)\/[^/]+/, '/$1/:code');
  }

  /**
   * Adds methods and getters to a structure or manager, or overrides existing ones. Describe new
   * members to TypeScript with `declare module 'atsomeone'`.
   *
   * Call it once, from a `static` block. Every client shares the structure, including clients
   * without the plugin, so find the plugin through `this.client`. In an override,
   * `super.method()` calls the version it replaces.
   *
   * @example
   * ```ts
   * class Votes extends Plugin {
   *   static {
   *     Plugin.extend(PartialUser, {
   *       async fetchVotes() {
   *         return this.client.plugin(Votes).count(this.id);
   *       },
   *     });
   *   }
   * }
   * ```
   */
  static extend<Structure extends object, Name extends keyof Structure>(
    structure: Class<Structure>,
    members: Pick<Structure, Name> & ThisType<Structure>,
  ) {
    const { prototype } = structure;
    const added = Object.getOwnPropertyDescriptors(members);
    const replaced = Object.entries(Object.getOwnPropertyDescriptors(prototype)) //
      .filter(([name]) => Object.hasOwn(added, name));

    // `super` in an object's method reads from the object's prototype
    const parent = Object.create(Object.getPrototypeOf(prototype), Object.fromEntries(replaced));
    Object.setPrototypeOf(members, parent);
    Object.defineProperties(prototype, added);
    remix(structure);
  }

  /** Attaches the plugin during client construction. */
  abstract setup(client: Client<readonly Plugin<Events, Name>[]>): void;

  /**
   * Tests whether this plugin handles the request. The client uses the first match.
   *
   * A plugin without this hook accepts all requests. For a request without a body, `data` is an
   * empty object.
   */
  accepts?(data: object, request: Request): boolean;

  /** Handles a request from Discord or a relay. */
  handle?(request: Request, context: Plugin.RequestContext): Promise<Response>;

  /**
   * Wraps each request the bot sends to the Discord API, including time spent waiting for rate
   * limits. Edit `request` before calling `next` to change what is sent. Failed requests throw.
   *
   * @returns The response from `next` or a replacement.
   */
  request?(
    request: Plugin.ApiRequest,
    next: () => Promise<Plugin.ApiResponse>,
  ): Promise<Plugin.ApiResponse>;

  /** Starts the plugin's persistent connection. */
  connect?(): Promise<void>;

  /** Stops the connections and background work started by `connect`. */
  destroy?(): Promise<void>;
}
