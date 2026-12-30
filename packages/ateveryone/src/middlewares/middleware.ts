import type { RepliableInteraction } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';
import type { Command } from '#/commands/command.js';
import type { MessageCommand } from '#/commands/message-command.js';
import type { UserCommand } from '#/commands/user-command.js';

export namespace Middleware {
  /** What `middlewares` takes: a middleware class. */
  export type Type = new () => Middleware<any>;

  /** Runs the next middleware, or what was used after the last one. */
  export type Next = () => Promise<void>;

  /** What was used. For a subcommand it is that, and not the group it is in. */
  export type Target = Command | UserCommand | MessageCommand | BaseAction;

  type IsAny<Value> = 0 extends 1 & Value ? true : false;
  // In an object, so that a middleware proving nothing does not affect what the others prove
  type Wrap<Types> = Types extends new () => Middleware<infer Proven>
    ? (proof: { of: IsAny<Proven> extends true ? unknown : Proven }) => void
    : never;

  /** Everything that some middlewares prove between them. */
  export type Proof<Types extends Type> = [Wrap<Types>] extends [
    (proof: infer All extends { of: unknown }) => void,
  ]
    ? All['of']
    : unknown;
}

/**
 * Runs around a command or action. One is made for each use, so it can keep things about it.
 *
 * `Proven` is what an interaction is known to have once it calls `next`.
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
  // Only a type. It goes both ways, or TypeScript would merge different ones in a list
  declare readonly '~proof': (proof: Proven) => Proven;

  /** Call `next` to carry on. Without calling it, nothing after this runs. */
  abstract run(
    interaction: RepliableInteraction,
    next: Middleware.Next,
    target: Middleware.Target,
  ): unknown;
}
