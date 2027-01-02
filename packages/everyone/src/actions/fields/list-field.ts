import type { ModalSubmitInteraction } from 'atsomeone';
import { Selected } from '../selected.js';
import { BaseField } from './base-field.js';

/** Base class for modal inputs that submit any number of values. */
export abstract class ListField<
  Kind extends BaseField.Type,
  Item,
  Data extends BaseField.Data<any> = BaseField.Data<Kind>,
> extends BaseField<Kind, Data> {
  ' read'(value: ModalSubmitInteraction.Value, { resolved }: ModalSubmitInteraction) {
    return Selected[' read'](this.type, (value ?? []) as string[], resolved) as Item[];
  }
}
