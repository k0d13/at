import type { APICollapsibleComponent, APIComponentInCollapsibleItem } from 'discord-api-types/v10';
import { BaseComponent } from './base-component.js';
import { Component } from './component.js';

export namespace CollapsibleComponent {
  export interface Item {
    label: string;
    description: string | undefined;
    expanded: boolean;
    components: Component.Of<APIComponentInCollapsibleItem>[];
  }
}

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
