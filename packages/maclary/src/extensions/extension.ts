import type { Interaction } from 'bitzer';
import type { BaseCommand } from '#/commands/base-command.js';

export namespace Extension {
  // What Discord is sent to register a command
  export type Body = ReturnType<BaseCommand['toJSON']>;
}

// Adds to a whole app, in ways that a middleware cannot
export abstract class Extension {
  // Around how a command is registered. Each call to next makes the command again
  describe?(next: () => Promise<Extension.Body>): Promise<Extension.Body>;
  // Around everything, including middlewares. Autocomplete has this too
  prepare?(interaction: Interaction, next: () => Promise<void>): Promise<void>;
}
