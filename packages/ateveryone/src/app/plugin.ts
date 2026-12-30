import type { Client, Plugin as ClientPlugin, Interaction } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';
import type { BaseCommand } from '#/commands/base-command.js';
import type { Event } from '#/events/event.js';
import type { LinkedRole } from '#/linked-roles/linked-role.js';

export namespace Plugin {
  /** What a plugin needs from the host, the same as for one on a client. */
  export type RequestContext = ClientPlugin.RequestContext;

  /**
   * Everything that can make something run, by name.
   *
   * A plugin that runs things by itself can add its own, by declaring it on this interface.
   */
  export interface Causes {
    /** Someone used a command or action, or is typing an option of one */
    interaction: Interaction;
    /** A plugin of the client emitted this event */
    event: Event<any>;
  }

  /** What made something run: exactly one of `Causes`, with the others undefined. */
  export type Cause = {
    [Name in keyof Causes]: Pick<Causes, Name> & {
      [Other in Exclude<keyof Causes, Name>]?: undefined;
    };
  }[keyof Causes];

  /** What a plugin does things by itself with. */
  export interface Context {
    client: Client;
    /** Run something inside the `prepare` of every plugin, as the app does for all it runs */
    run(cause: Cause, work: () => Promise<void>): Promise<void>;
  }

  /** What a plugin has when a host calls `app.tick`. */
  export interface TickContext extends Context, RequestContext {}

  /** What Discord is sent to register an app. */
  export interface Description {
    commands: ReturnType<BaseCommand['toJSON']>[];
    /** What its linked role can ask for, if it has one */
    linkedRole?: ReturnType<LinkedRole['toJSON']> | undefined;
  }
}

/**
 * Adds to a whole app, in ways that a middleware cannot. A client has plugins of its own.
 *
 * @example
 * ```ts
 * const app = new App({
 *   client,
 *   commands: [Hug],
 *   plugins: [new SayKit({ catalogue, scope })],
 * });
 * ```
 */
export abstract class Plugin {
  /** The buttons, menus and views this sends, so that they are answered. */
  readonly actions: readonly BaseAction.Type[] = [];

  /** Start what keeps going by itself. It can be called again while that is still going. */
  connect?(context: Plugin.Context): Promise<void>;

  /** Stop what `connect` started. */
  destroy?(): Promise<void>;

  /**
   * Do what is due by now, and be done once that is.
   *
   * It is for hosts that cannot stay on, which call it now and then in place of `connect`.
   */
  tick?(context: Plugin.TickContext): Promise<void>;

  /** Runs around how the app is registered. Each call to `next` makes all of it again. */
  describe?(next: () => Promise<Plugin.Description>): Promise<Plugin.Description>;

  /**
   * Runs around everything the app runs: commands and actions with their middlewares, autocomplete,
   * events, and what plugins do by themselves, such as tasks.
   */
  prepare?(cause: Plugin.Cause, next: () => Promise<void>): Promise<void>;
}
