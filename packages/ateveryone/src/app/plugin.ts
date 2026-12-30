import type { Client, Plugin as ClientPlugin, Interaction } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';
import type { BaseCommand } from '#/commands/base-command.js';
import type { LinkedRole } from '#/linked-roles/linked-role.js';

export namespace Plugin {
  /** What a plugin needs from the host, the same as for one on a client. */
  export type RequestContext = ClientPlugin.RequestContext;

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
  connect?(client: Client): Promise<void>;

  /** Stop what `connect` started. */
  destroy?(): Promise<void>;

  /**
   * Do what is due by now, and be done once that is.
   *
   * It is for hosts that cannot stay on, which call it now and then in place of `connect`.
   */
  tick?(client: Client, context: Plugin.RequestContext): Promise<void>;

  /** Runs around how the app is registered. Each call to `next` makes all of it again. */
  describe?(next: () => Promise<Plugin.Description>): Promise<Plugin.Description>;

  /** Runs around everything, including middlewares. Autocomplete has this too. */
  prepare?(interaction: Interaction, next: () => Promise<void>): Promise<void>;
}
