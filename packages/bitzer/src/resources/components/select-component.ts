import type {
  APIAutoPopulatedSelectMenuComponent,
  APIChannelSelectComponent,
  APIMentionableSelectComponent,
  APIRoleSelectComponent,
  APISelectMenuComponent,
  APIStringSelectComponent,
  APIUserSelectComponent,
} from 'discord-api-types/v10';
import { Component } from './component.js';

export abstract class SelectComponent<
  D extends APISelectMenuComponent = APISelectMenuComponent,
> extends Component<D> {
  get customId() {
    return this['~data'].custom_id;
  }
  get placeholder() {
    return this['~data'].placeholder;
  }
  get minValues() {
    return this['~data'].min_values ?? 1;
  }
  get maxValues() {
    return this['~data'].max_values ?? 1;
  }
  get disabled() {
    return this['~data'].disabled ?? false;
  }
}

export class StringSelectComponent extends SelectComponent<APIStringSelectComponent> {
  get options() {
    return this['~data'].options.map((option) => ({
      label: option.label,
      value: option.value,
      description: option.description,
      emoji: this['~emoji'](option.emoji),
      default: option.default ?? false,
    }));
  }
}

// Discord fills these in, so they only have what was picked to begin with
export abstract class AutoSelectComponent<
  D extends APIAutoPopulatedSelectMenuComponent = APIAutoPopulatedSelectMenuComponent,
> extends SelectComponent<D> {
  get defaultValues(): NonNullable<D['default_values']> | [] {
    return this['~data'].default_values ?? [];
  }
}

export class UserSelectComponent extends AutoSelectComponent<APIUserSelectComponent> {}

export class RoleSelectComponent extends AutoSelectComponent<APIRoleSelectComponent> {}

export class MentionableSelectComponent extends AutoSelectComponent<APIMentionableSelectComponent> {}

export class ChannelSelectComponent extends AutoSelectComponent<APIChannelSelectComponent> {
  // Undefined if any type can be picked
  get channelTypes() {
    return this['~data'].channel_types;
  }
}
