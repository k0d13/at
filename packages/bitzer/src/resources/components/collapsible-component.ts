import type { APICollapsibleComponent, APIComponentInCollapsibleItem } from 'discord-api-types/v10';
import { Component } from './component.js';
import { Components } from './components.js';

export namespace CollapsibleComponent {
  export interface Item {
    label: string;
    description: string | undefined;
    expanded: boolean;
    components: Components.Of<APIComponentInCollapsibleItem>[];
  }
}

export class CollapsibleComponent extends Component<APICollapsibleComponent> {
  get items(): CollapsibleComponent.Item[] {
    return this['~data'].items.map(({ label, description, expanded, components }) => ({
      label,
      description,
      expanded: expanded ?? false,
      components: components.map((data) => Components.create(this.client, data)),
    }));
  }

  override get '~children'(): Component[] {
    return this.items.flatMap((item) => item.components);
  }
}
