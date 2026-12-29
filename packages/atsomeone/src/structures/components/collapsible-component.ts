import type { APICollapsibleComponent, APIComponentInCollapsibleItem } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';

export namespace CollapsibleComponent {
  /** One part of a collapsible, which can be opened and closed. */
  export interface Item {
    /** The heading of the item */
    label: string;
    /** Text below the label */
    description: string | undefined;
    /** Whether it is open when the message is first shown */
    expanded: boolean;
    /** What is inside the item */
    components: Component.Of<APIComponentInCollapsibleItem>[];
  }
}

/** A list of items that can be opened and closed. */
export class CollapsibleComponent extends BaseComponent<APICollapsibleComponent> {
  get items(): CollapsibleComponent.Item[] {
    return this['~data'].items.map(({ label, description, expanded, components }) => ({
      label,
      description,
      expanded: expanded ?? false,
      components: components.map((data) => Component.create(this.client, data)),
    }));
  }

  override get '~children'(): Component[] {
    return this.items.flatMap((item) => item.components);
  }
}
