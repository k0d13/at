import { Collection } from '@discordjs/collection';
import { type APIModalSubmission, ComponentType, type Snowflake } from 'discord-api-types/v10';
import { MissingFieldError } from '#/errors/missing-field-error.js';
import { WrongFieldTypeError } from '#/errors/wrong-field-type-error.js';
import type { ModalSubmitInteraction } from './modal-submit-interaction.js';
import type { Resolved } from './resolved.js';

/**
 * Submitted modal fields, read by custom ID. Each method throws if the modal has no such field, or
 * it is of another type.
 */
export class ModalSubmitFields {
  readonly '~data' = new Map<
    string,
    { type: ComponentType; value: ModalSubmitInteraction.Value }
  >();
  readonly #resolved: Resolved;

  constructor(rows: APIModalSubmission['components'], resolved: Resolved) {
    this.#resolved = resolved;

    for (const row of rows) {
      if (row.type === ComponentType.ActionRow)
        for (const { custom_id, type, value } of row.components)
          this['~data'].set(custom_id, { type, value });

      if (row.type === ComponentType.Label) {
        const field = row.component;
        const value = 'values' in field ? field.values : field.value;
        this['~data'].set(field.custom_id, { type: field.type, value });
      }
    }
  }

  /** Returns the entered text, which is an empty string if left blank. */
  getTextInputValue(customId: string) {
    return this.#get(customId, ComponentType.TextInput) as string;
  }

  /** Returns the values selected in a string select menu. */
  getStringSelectValues(customId: string) {
    return this.#values(customId, ComponentType.StringSelect);
  }

  /** Returns the users selected in a user or mentionable select menu. */
  getSelectedUsers(customId: string) {
    const ids = this.#values(customId, ComponentType.UserSelect, ComponentType.MentionableSelect);
    return this.#collect(ids, (id) => this.#resolved.user(id));
  }

  /**
   * Returns the guild members selected in a user or mentionable select menu, leaving out users who
   * are not in the guild.
   */
  getSelectedMembers(customId: string) {
    const ids = this.#values(customId, ComponentType.UserSelect, ComponentType.MentionableSelect);
    return this.#collect(ids, (id) => this.#resolved.member(id));
  }

  /** Returns the roles selected in a role or mentionable select menu. */
  getSelectedRoles(customId: string) {
    const ids = this.#values(customId, ComponentType.RoleSelect, ComponentType.MentionableSelect);
    return this.#collect(ids, (id) => this.#resolved.role(id));
  }

  /** Returns the users and roles selected in a mentionable select menu. */
  getSelectedMentionables(customId: string) {
    const ids = this.#values(customId, ComponentType.MentionableSelect);
    return this.#collect(ids, (id) => this.#resolved.user(id) ?? this.#resolved.role(id));
  }

  /** Returns the channels selected in a channel select menu. */
  getSelectedChannels(customId: string) {
    const ids = this.#values(customId, ComponentType.ChannelSelect);
    return this.#collect(ids, (id) => this.#resolved.channel(id));
  }

  /** Returns the uploaded files. */
  getUploadedFiles(customId: string) {
    const ids = this.#values(customId, ComponentType.FileUpload);
    return this.#collect(ids, (id) => this.#resolved.attachment(id));
  }

  /** Returns the value of the selected radio button, or `undefined` if none is selected. */
  getRadioGroup(customId: string) {
    return (this.#get(customId, ComponentType.RadioGroup) ?? undefined) as string | undefined;
  }

  /** Returns the values of the selected checkboxes in a group. */
  getCheckboxGroup(customId: string) {
    return this.#values(customId, ComponentType.CheckboxGroup);
  }

  /** Returns whether a checkbox is selected. */
  getCheckbox(customId: string) {
    return this.#get(customId, ComponentType.Checkbox) === true;
  }

  /**
   * Returns the picked colour as a numeric RGB value, or `undefined` if none is picked. Colour
   * pickers are in preview and may be unavailable to some bots.
   */
  getPickedColor(customId: string) {
    return (this.#get(customId, ComponentType.ColorPicker) ?? undefined) as number | undefined;
  }

  #get(customId: string, ...types: ComponentType[]) {
    const field = this['~data'].get(customId);
    if (!field) throw new MissingFieldError({ field: customId, given: [...this['~data'].keys()] });

    if (!types.includes(field.type))
      throw new WrongFieldTypeError({
        field: customId,
        actual: ComponentType[field.type],
        expected: types.map((type) => ComponentType[type]),
      });

    return field.value;
  }

  #values(customId: string, ...types: ComponentType[]) {
    return (this.#get(customId, ...types) ?? []) as string[];
  }

  // Leaves out anything Discord did not resolve
  #collect<Value>(ids: readonly Snowflake[], find: (id: Snowflake) => Value | undefined) {
    const found = new Collection<Snowflake, Value>();
    for (const id of ids) {
      const value = find(id);
      if (value !== undefined) found.set(id, value);
    }

    return found;
  }
}
