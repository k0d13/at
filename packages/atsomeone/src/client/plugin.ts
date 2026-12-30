import type { EventEmitter } from '#/utils/event-emitter.js';
import type { Client } from './client.js';

export namespace Plugin {
  /**
   * What a plugin needs from the host to handle a request.
   *
   * Work that outlives the response goes to `waitUntil`, or a serverless host would cut it off.
   */
  export interface RequestContext {
    waitUntil(work: Promise<unknown>): void;
  }

  type Intersect<Union> = (Union extends unknown ? (value: Union) => void : never) extends (
    value: infer All,
  ) => void
    ? All
    : never;

  /** The events all of these plugins add to a client. */
  export type EventsOf<Plugins extends readonly Plugin<any, any>[]> =
    Intersect<Plugins[number]['~events']> extends infer Events extends EventEmitter.Events
      ? Events
      : {};

  /** The env variables these plugins need. */
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = Plugins[number]['~env'];
}

/** Adds to a client, usually a way of receiving events. */
export abstract class Plugin<Events extends EventEmitter.Events = {}, Name extends string = never> {
  // Only types: the events this adds to a client, and the env variables it needs from one
  declare readonly '~events': Events;
  declare readonly '~env': Name;

  /** Attach to a client, which calls this as it is made. */
  abstract setup(client: Client<readonly Plugin<Events, Name>[]>): void;

  /**
   * Whether a request is for this plugin, by its body or anything else about it.
   *
   * For plugins that get events from requests, as one URL can be for several of them. Without this,
   * it takes any. `data` is empty for a `GET` request, as those have no body.
   */
  accepts?(data: object, request: Request): boolean;

  /** Respond to a request from Discord or a relay. */
  handle?(request: Request, context: Plugin.RequestContext): Promise<Response>;

  /** Open the connection, for plugins that get events from one they keep open. */
  connect?(): Promise<void>;

  /** Close what `connect` opened. */
  destroy?(): Promise<void>;
}
