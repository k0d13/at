import type { Payload } from 'atsomeone';
import type { APISelectMenuOption } from 'discord-api-types/v10';
import { Selected } from './selected.js';

export namespace Choice {
  /** A menu choice. A string serves as both label and value. */
  export type Data<Value extends string = string> =
    | Value
    | (Payload.Body<Omit<APISelectMenuOption, 'value'>> & { value: Value });

  /** Values of a list, or any string if it is empty, as `with` can fill it in later. */
  export type Known<Value extends string> = [Value] extends [never] ? string : Value;

  type ValueOf<Item> = Item extends string
    ? Item
    : Item extends { value: infer Value extends string }
      ? Value
      : never;

  /** Values that a list of choices can submit. */
  export type Value<Choices extends readonly Data[]> = Known<ValueOf<Choices[number]>>;
}

/** Converts choices to Discord's payload format. */
export class Choice extends null {
  // Without `selected`, choices keep their own defaults
  static '~write'(
    choices: readonly Choice.Data[],
    selected?: Selected.Some<string>,
  ): Payload.Body<APISelectMenuOption>[] {
    const values = selected === undefined ? undefined : Selected['~list'](selected);
    return choices.map((choice) => {
      const body = typeof choice === 'string' ? { label: choice, value: choice } : choice;
      return values ? { ...body, default: values.includes(body.value) } : body;
    });
  }
}
