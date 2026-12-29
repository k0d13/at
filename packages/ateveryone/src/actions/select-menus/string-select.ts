import type { ComponentInteraction, Payload } from 'atsomeone';
import { type APISelectMenuComponent, ComponentType } from 'discord-api-types/v10';
import { Choice } from '../choice.js';
import { SelectMenu } from './select-menu.js';

export namespace StringSelect {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends StringSelect> = SelectMenu.Interaction<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends StringSelect> = SelectMenu.State<Self>;
}

/** A menu of choices of your own, giving `run` the values of those picked. */
export abstract class StringSelect extends SelectMenu<string, SelectMenu.StringOptions> {
  readonly type = ComponentType.StringSelect;

  /** What to pick from. A string is both what is shown and the value. */
  abstract readonly choices: readonly Choice.Data[];

  '~values'({ values }: ComponentInteraction) {
    return values;
  }

  override '~write'(
    customId: string,
    { choices = this.choices, ...options }: SelectMenu.StringOptions,
  ) {
    return {
      ...super['~write'](customId, options),
      options: choices.map((choice) => Choice['~write'](choice)),
    } as Payload.Body<APISelectMenuComponent>;
  }
}
