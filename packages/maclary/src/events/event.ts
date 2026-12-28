import type { Client, Plugin } from 'bitzer';

export namespace Event {
  export type Type = new (client: any) => Event<any>;

  // What run is given, for an event to say with its own class
  export type Args<E extends Event<any>> = E['~plugin']['~events'][E['name']];
}

// P is the plugin the event comes from. Unlike commands, one is made for each client
export abstract class Event<P extends Plugin<any, any>> {
  // Only a type
  declare readonly '~plugin': P;
  readonly client: Client<[P]>;
  abstract readonly name: keyof P['~events'] & string;

  constructor(client: Client<[P]>) {
    this.client = client;
  }

  abstract run(...args: any[]): unknown;
}
