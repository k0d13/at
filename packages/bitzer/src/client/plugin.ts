import type { EventEmitter } from '#/utils/event-emitter.js';
import type { Client } from './client.js';

export namespace Plugin {
  // Work that outlives the response goes to waitUntil, or a serverless host would cut it off
  export interface RequestContext {
    waitUntil(work: Promise<unknown>): void;
  }

  type Intersect<Union> = (Union extends unknown ? (value: Union) => void : never) extends (
    value: infer All,
  ) => void
    ? All
    : never;

  export type EventsOf<Plugins extends readonly Plugin<any, any>[]> =
    Intersect<Plugins[number]['~events']> extends infer Events extends EventEmitter.Events
      ? Events
      : {};
  export type EnvOf<Plugins extends readonly Plugin<any, any>[]> = Plugins[number]['~env'];
}

export abstract class Plugin<Events extends EventEmitter.Events = {}, Name extends string = never> {
  // Only types: the events this adds to a client, and the env variables it needs from one
  declare readonly '~events': Events;
  declare readonly '~env': Name;

  abstract setup(client: Client<readonly Plugin<Events, Name>[]>): void;

  // For plugins that get events from requests. One URL can be for several, so each says what it takes
  accepts?(data: object): boolean;
  handle?(request: Request, context: Plugin.RequestContext): Promise<Response>;
  // For plugins that get events from a connection they keep open
  connect?(): Promise<void>;
}
