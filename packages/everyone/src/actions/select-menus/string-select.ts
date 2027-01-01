import type { MessageComponentInteraction, Payload } from 'atsomeone';
import { type APISelectMenuComponent, ComponentType } from 'discord-api-types/v10';
import { Choice } from '../choice.js';
import { SelectMenu } from './select-menu.js';

export namespace StringSelect {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends StringSelect> = SelectMenu.Interaction<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends StringSelect> = SelectMenu.State<Self>;

  /** Values passed to `run`, narrowed to those in `choices` when declared `as const`. */
  export type Values<Self extends StringSelect> = Choice.Value<Self['choices']>[];
}

/** Passes the selected choice values to `run`. */
export abstract class StringSelect extends SelectMenu<string, SelectMenu.StringOptions> {
  readonly type = ComponentType.StringSelect;

  /**
   * Available choices. A string serves as both label and value. Add `as const` for
   * `StringSelect.Values` to narrow the values.
   */
  abstract readonly choices: readonly Choice.Data[];

  '~values'({ values }: MessageComponentInteraction) {
    return values;
  }

  override '~write'(
    customId: string,
    { choices = this.choices, selected, ...options }: SelectMenu.StringOptions,
  ) {
    return {
      ...super['~write'](customId, options),
      options: Choice['~write'](choices, selected),
    } as Payload.Body<APISelectMenuComponent>;
  }
}
