import type { Client, Plugin as ClientPlugin, Interaction } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';
import type { BaseCommand } from '#/commands/base-command.js';
import type { Event } from '#/events/event.js';
import type { LinkedRole } from '#/linked-roles/linked-role.js';

export namespace Plugin {
  /** Host context for HTTP requests, shared with client plugins. */
  export type RequestContext = ClientPlugin.RequestContext;

  /**
   * Named triggers for app handlers. Plugins can extend this interface to declare additional
   * triggers.
   */
  export interface Causes {
    /** Command, action or autocomplete interaction. */
    interaction: Interaction;
    /** Event emitted by a client plugin. */
    event: Event<any>;
  }

  /** Trigger for the current handler. Exactly one property from `Causes` is defined. */
  export type Cause = {
    [Name in keyof Causes]: Pick<Causes, Name> & {
      [Other in Exclude<keyof Causes, Name>]?: undefined;
    };
  }[keyof Causes];

  /** Client and execution context for plugin background work. */
  export interface Context {
    client: Client;
    /** Runs work through every registered plugin's `run` hook. */
    run(cause: Cause, work: () => Promise<void>): Promise<void>;
  }

  /** Plugin context for a host-triggered `app.tick()` call. */
  export interface TickContext extends Context, RequestContext {}

  /** Command and linked role definitions for Discord registration. */
  export interface Description {
    commands: ReturnType<BaseCommand['toJSON']>[];
    /** Linked role requirement definitions, if configured. */
    linkedRole?: ReturnType<LinkedRole['toJSON']> | undefined;
  }
}

/**
 * Extends the app with handler hooks, registration changes or background work. Client plugins
 * provide separate event sources.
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
  /** Action classes for the buttons, menus and views this handler sends. */
  readonly actions: readonly BaseAction.Type[] = [];

  /** Starts background work. May be called again while the plugin is active. */
  connect?(context: Plugin.Context): Promise<void>;

  /** Stops the connections and background work started by `connect`. */
  destroy?(): Promise<void>;

  /**
   * Processes work due at the current time. Resolves when the work finishes. Serverless hosts
   * invoke this hook through `app.tick()`.
   */
  tick?(context: Plugin.TickContext): Promise<void>;

  /** Wraps registration payload generation. Each call to `next` builds a fresh payload. */
  describe?(next: () => Promise<Plugin.Description>): Promise<Plugin.Description>;

  /**
   * Wraps commands, actions, their middleware, autocomplete requests, events and plugin work such
   * as scheduled tasks. To wrap requests to the Discord API, use the `request` hook of a client
   * plugin.
   */
  run?(cause: Plugin.Cause, next: () => Promise<void>): Promise<void>;
}
