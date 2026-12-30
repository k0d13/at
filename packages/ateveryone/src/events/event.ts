import type { Client, Plugin } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';

export namespace Event {
  /** What `events` takes: an event class. */
  export type Type = new (client: any) => Event<any>;

  /** What `run` is given, for an event to say with its own class. */
  export type Args<Self extends Event<any>> = Self['~plugin']['~events'][Self['name']];
}

/**
 * Runs code when a plugin emits an event. `Source` is that plugin.
 *
 * Unlike commands, one is made for each client.
 *
 * @example
 * ```ts
 * class Welcome extends Event<Gateway> {
 *   readonly name = Gateway.Events.GuildMemberAdd;
 *
 *   async run(...[member]: Event.Args<Welcome>) {
 *     await member.user.send(`Welcome to ${member.guild}`);
 *   }
 * }
 * ```
 */
export abstract class Event<Source extends Plugin<any, any>> {
  // Only a type
  declare readonly '~plugin': Source;

  /** The client the event came from. */
  readonly client: Client<[Source]>;

  /** The event to listen for. Keep it `readonly`, or `run` cannot be typed. */
  abstract readonly name: keyof Source['~events'] & string;

  /** The buttons, menus and views this sends, so that they are answered. */
  readonly actions: readonly BaseAction.Type[] = [];

  constructor(client: Client<[Source]>) {
    this.client = client;
  }

  /** Handle the event, with what the plugin emits for it. */
  abstract run(...args: any[]): unknown;
}
