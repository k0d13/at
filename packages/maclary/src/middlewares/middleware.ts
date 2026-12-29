import type { RepliableInteraction } from 'bitzer';
import type { Action } from '#/actions/action.js';
import type { Command } from '#/commands/command.js';
import type { MessageCommand } from '#/commands/message-command.js';
import type { UserCommand } from '#/commands/user-command.js';

export namespace Middleware {
  export type Type = new () => Middleware<any>;
  // Runs the next middleware, or what was used if there are no more
  export type Next = () => Promise<void>;
  // What was used. For a subcommand it is that, and not the group it is in
  export type Target = Command | UserCommand | MessageCommand | Action;

  type IsAny<T> = 0 extends 1 & T ? true : false;
  // Wrapped, so that nothing proven stays separate from what is
  type Wrap<T> = T extends new () => Middleware<infer Proven>
    ? (proof: { of: IsAny<Proven> extends true ? unknown : Proven }) => void
    : never;
  // Everything that some middlewares prove between them
  export type Proof<T extends Type> = [Wrap<T>] extends [
    (proof: infer P extends { of: unknown }) => void,
  ]
    ? P['of']
    : unknown;
}

// Runs around a command or action. One is made for each use, so it can keep things about it.
// Proven is what an interaction is known to have once it calls next
export abstract class Middleware<Proven = unknown> {
  // Only a type. It goes both ways, or TypeScript would merge different ones in a list
  declare readonly '~proof': (proof: Proven) => Proven;

  // Without calling next, nothing after it runs
  abstract run(
    interaction: RepliableInteraction,
    next: Middleware.Next,
    target: Middleware.Target,
  ): unknown;
}
