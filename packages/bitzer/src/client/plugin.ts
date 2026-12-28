import type { EventEmitter } from '#/utils/event-emitter.js';
import type { Client } from './client.js';

export namespace Plugin {
  // Work that outlives the response goes to waitUntil, or a serverless host would cut it off
  export interface RequestContext {
    waitUntil(work: Promise<unknown>): void;
  }

  type Intersect<U> = (U extends unknown ? (value: U) => void : never) extends (
    value: infer I,
  ) => void
    ? I
    : never;

  export type EventsOf<P extends readonly Plugin<any, any>[]> =
    Intersect<P[number]['~events']> extends infer E extends EventEmitter.Events ? E : {};
  export type EnvOf<P extends readonly Plugin<any, any>[]> = P[number]['~env'];
}

export abstract class Plugin<E extends EventEmitter.Events = {}, V extends string = never> {
  // Only types: the events this adds to a client, and the env variables it needs from one
  declare readonly '~events': E;
  declare readonly '~env': V;

  abstract setup(client: Client<readonly Plugin<E, V>[]>): void;

  // For plugins that get events from requests. One URL can be for several, so each says what it takes
  accepts?(data: object): boolean;
  handle?(request: Request, context: Plugin.RequestContext): Promise<Response>;
  // For plugins that get events from a connection they keep open
  connect?(): Promise<void>;
}
