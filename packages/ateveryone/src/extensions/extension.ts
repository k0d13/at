import type { Interaction } from 'atsomeone';
import type { BaseCommand } from '#/commands/base-command.js';
import type { LinkedRole } from '#/linked-roles/linked-role.js';

export namespace Extension {
  /** What Discord is sent to register an app. */
  export interface Description {
    commands: ReturnType<BaseCommand['toJSON']>[];
    /** What its linked role can ask for, if it has one */
    linkedRole?: ReturnType<LinkedRole['toJSON']> | undefined;
  }
}

/**
 * Adds to a whole app, in ways that a middleware cannot.
 *
 * @example
 * ```ts
 * const app = new App({
 *   client,
 *   commands: [Hug],
 *   extensions: [new SayKit({ catalogue, scope })],
 * });
 * ```
 */
export abstract class Extension {
  /** Runs around how the app is registered. Each call to `next` makes all of it again. */
  describe?(next: () => Promise<Extension.Description>): Promise<Extension.Description>;

  /** Runs around everything, including middlewares. Autocomplete has this too. */
  prepare?(interaction: Interaction, next: () => Promise<void>): Promise<void>;
}
