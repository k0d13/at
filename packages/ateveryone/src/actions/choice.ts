import type { Payload } from 'atsomeone';
import type { APISelectMenuOption } from 'discord-api-types/v10';

export namespace Choice {
  /** Something to pick. Just a string when what is shown is also the value. */
  export type Data = string | Payload.Body<APISelectMenuOption>;
}

/** Turns a choice into what Discord is sent. */
export class Choice extends null {
  static '~write'(choice: Choice.Data): Payload.Body<APISelectMenuOption> {
    return typeof choice === 'string' ? { label: choice, value: choice } : choice;
  }
}
