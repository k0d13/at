import type { Interaction, RepliableInteraction } from 'bitzer';
import type { Action } from '#/actions/action.js';
import type { BaseCommand } from '#/commands/base-command.js';
import type { Command } from '#/commands/command.js';
import type { MessageCommand } from '#/commands/message-command.js';
import type { UserCommand } from '#/commands/user-command.js';

export namespace Extension {
  // What was used. For a subcommand it is that, and not the group it is in
  export type Target = Command | UserCommand | MessageCommand | Action;
  // What Discord is sent to register a command
  export type Body = ReturnType<BaseCommand['toJSON']>;
}

// Adds to every command and action in an app
export abstract class Extension {
  // Around how a command is registered. Each call to next makes the command again
  describe?(next: () => Promise<Extension.Body>): Promise<Extension.Body>;
  // Around everything, including preconditions. Autocomplete has this too
  prepare?(interaction: Interaction, next: () => Promise<void>): Promise<void>;
  // Around running it, once its preconditions pass. Without calling next, it does not run
  wrap?(
    interaction: RepliableInteraction,
    target: Extension.Target,
    next: () => Promise<void>,
  ): Promise<void>;
}
