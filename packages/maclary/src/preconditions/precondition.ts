import type { RepliableInteraction } from 'bitzer';

export namespace Precondition {
  export type Type = new () => Precondition<any>;

  type IsAny<T> = 0 extends 1 & T ? true : false;
  // Wrapped, so that nothing proven stays separate from what is
  type Wrap<T> = T extends new () => Precondition<infer N>
    ? (proof: { of: IsAny<N> extends true ? unknown : N }) => void
    : never;
  // Everything that some preconditions prove between them
  export type Proof<T extends Type> = [Wrap<T>] extends [
    (proof: infer P extends { of: unknown }) => void,
  ]
    ? P['of']
    : unknown;
}

// Decides whether something can run. One is made for each check, so it can keep why it said no.
// N is what an interaction is known to have once it passes
export abstract class Precondition<N = unknown> {
  // Only a type. It goes both ways, or TypeScript would merge different ones in a list
  declare readonly '~proof': (proof: N) => N;

  abstract check(interaction: RepliableInteraction): boolean | Promise<boolean>;
}
