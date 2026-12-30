import type { Client, Plugin } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';

export namespace Event {
  /** Event handler class accepted by `events`. */
  export type Type = new (client: any) => Event<any>;

  /** Arguments passed to `run`, inferred from the source plugin and event name. */
  export type Args<Self extends Event<any>> = (Self['~plugin']['~events'] &
    Client.Events)[Self['name']];
}

/**
 * Handles an event emitted by the `Source` plugin. Each client gets its own handler instance.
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
  // Carries the plugin type without adding a runtime field
  declare readonly '~plugin': Source;

  /** Client that emitted the event. */
  readonly client: Client<[Source]>;

  /**
   * Event name from the source plugin or `Client.Events`. Declare it `readonly` to preserve argument
   * inference for `run`.
   */
  abstract readonly name: keyof (Source['~events'] & Client.Events) & string;

  /** Action classes for the buttons, menus and views this handler sends. */
  readonly actions: readonly BaseAction.Type[] = [];

  constructor(client: Client<[Source]>) {
    this.client = client;
  }

  /** Handles the arguments emitted by the source plugin. */
  abstract run(...args: any[]): unknown;
}
