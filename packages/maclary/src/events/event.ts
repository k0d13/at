import type { Client, Plugin } from 'bitzer';

export namespace Event {
  export type Type = new (client: any) => Event<any>;

  // What run is given, for an event to say with its own class
  export type Args<Self extends Event<any>> = Self['~plugin']['~events'][Self['name']];
}

// P is the plugin the event comes from. Unlike commands, one is made for each client
export abstract class Event<Source extends Plugin<any, any>> {
  // Only a type
  declare readonly '~plugin': Source;
  readonly client: Client<[Source]>;
  abstract readonly name: keyof Source['~events'] & string;

  constructor(client: Client<[Source]>) {
    this.client = client;
  }

  abstract run(...args: any[]): unknown;
}
