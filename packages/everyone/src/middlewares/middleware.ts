import type { RepliableInteraction } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';
import type { Command } from '#/commands/command.js';
import type { MessageCommand } from '#/commands/message-command.js';
import type { UserCommand } from '#/commands/user-command.js';

export namespace Middleware {
  /** Middleware class accepted by `middlewares`. */
  export type Type = new () => Middleware<any>;

  /** Invokes the next middleware or the target handler at the end of the chain. */
  export type Next = () => Promise<void>;

  /** Target command or action. For subcommands, this is the selected subcommand. */
  export type Target = Command | UserCommand | MessageCommand | BaseAction;

  type IsAny<Value> = 0 extends 1 & Value ? true : false;
  // Wrap each proof so middleware with no guarantees cannot erase the others
  type Wrap<Types> = Types extends new () => Middleware<infer Proven>
    ? (proof: { of: IsAny<Proven> extends true ? unknown : Proven }) => void
    : never;

  /** Combined interaction properties guaranteed by the middleware chain. */
  export type Proof<Types extends Type> = [Wrap<Types>] extends [
    (proof: infer All extends { of: unknown }) => void,
  ]
    ? All['of']
    : unknown;
}

/**
 * Wraps a command or action. Each interaction gets a fresh middleware instance. `Proven` describes
 * the properties guaranteed when the middleware calls `next`.
 *
 * @example
 * ```ts
 * class OwnerOnly extends Middleware {
 *   async run(interaction: RepliableInteraction, next: Middleware.Next) {
 *     if (interaction.user.id === ownerId) return next();
 *     await interaction.reply('Only my owner can use this');
 *   }
 * }
 * ```
 */
export abstract class Middleware<Proven = unknown> {
  // Using Proven as both input and output keeps distinct middleware types from collapsing in a
  // list
  declare readonly ' proof': (proof: Proven) => Proven;

  /** Calls `next` to continue. Returning without calling `next` stops the chain. */
  abstract run(
    interaction: RepliableInteraction,
    next: Middleware.Next,
    target: Middleware.Target,
  ): unknown;
}
