import type { Payload } from 'atsomeone';
import type { APISelectMenuOption } from 'discord-api-types/v10';

export namespace Choice {
  /** A menu choice. A string serves as both label and value. */
  export type Data = string | Payload.Body<APISelectMenuOption>;
}

/** Converts a choice to Discord's payload format. */
export class Choice extends null {
  static '~write'(choice: Choice.Data): Payload.Body<APISelectMenuOption> {
    return typeof choice === 'string' ? { label: choice, value: choice } : choice;
  }
}
