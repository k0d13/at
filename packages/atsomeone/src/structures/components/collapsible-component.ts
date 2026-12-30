import type { APICollapsibleComponent, APIComponentInCollapsibleItem } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';

export namespace CollapsibleComponent {
  /** An expandable item in a collapsible component. */
  export interface Item {
    /** Item heading. */
    label: string;
    /** Secondary text below the heading. */
    description: string | undefined;
    /** Whether the item is expanded initially. */
    expanded: boolean;
    /** Components displayed inside the expanded item. */
    components: Component.Of<APIComponentInCollapsibleItem>[];
  }
}

/** A list of independently expandable items. */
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
