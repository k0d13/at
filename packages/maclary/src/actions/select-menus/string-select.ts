import type { ComponentInteraction, Payload } from 'bitzer';
import { type APISelectMenuComponent, ComponentType } from 'discord-api-types/v10';
import { Choice } from '../choice.js';
import { SelectMenu } from './select-menu.js';

export namespace StringSelect {
  export type Interaction<S extends StringSelect> = SelectMenu.Interaction<S>;
  export type State<S extends StringSelect> = SelectMenu.State<S>;
}

export abstract class StringSelect extends SelectMenu<string, SelectMenu.StringOptions> {
  readonly type = ComponentType.StringSelect;
  abstract readonly choices: readonly Choice.Data[];

  protected '~values'({ values }: ComponentInteraction) {
    return values;
  }

  override '~write'(
    customId: string,
    { choices = this.choices, ...options }: SelectMenu.StringOptions,
  ) {
    return {
      ...super['~write'](customId, options),
      options: choices.map((choice) => Choice.write(choice)),
    } as Payload.Body<APISelectMenuComponent>;
  }
}
