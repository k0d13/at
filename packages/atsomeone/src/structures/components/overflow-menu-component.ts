import type { APIOverflowMenuComponent } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import type { Component } from './component.js';
import { MenuActionItemComponent } from './menu-action-item-component.js';

/** An overflow menu with grouped actions. */
export class OverflowMenuComponent extends BaseComponent<APIOverflowMenuComponent> {
  get groups() {
    return this['~data'].groups.map(({ label, components }) => ({
      label,
      components: components.map((data) => new MenuActionItemComponent(this.client, data)),
    }));
  }

  override get '~children'(): Component[] {
    return this.groups.flatMap((group) => group.components);
  }
}
