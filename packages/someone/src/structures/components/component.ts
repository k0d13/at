import { type APIMessageComponent, ComponentType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ActionRowComponent } from './action-row-component.js';
import { BaseComponent } from './base-component.js';
import { ButtonComponent } from './button-component.js';
import { ChannelSelectComponent } from './channel-select-component.js';
import { CollapsibleComponent } from './collapsible-component.js';
import { ContainerComponent } from './container-component.js';
import { FileComponent } from './file-component.js';
import { MediaGalleryComponent } from './media-gallery-component.js';
import { MentionableSelectComponent } from './mentionable-select-component.js';
import { MenuActionItemComponent } from './menu-action-item-component.js';
import { OverflowMenuComponent } from './overflow-menu-component.js';
import { RoleSelectComponent } from './role-select-component.js';
import { SectionComponent } from './section-component.js';
import { SeparatorComponent } from './separator-component.js';
import { StringSelectComponent } from './string-select-component.js';
import { TextDisplayComponent } from './text-display-component.js';
import { ThumbnailComponent } from './thumbnail-component.js';
import { UserSelectComponent } from './user-select-component.js';

/** Union of message component classes. Check `type` to narrow the component. */
export type Component = Component.Types[keyof Component.Types];

export namespace Component {
  /** Raw message component payload from Discord. */
  export type Data = APIMessageComponent;

  /** Maps Discord component types to component classes. */
  export interface Types {
    [ComponentType.ActionRow]: ActionRowComponent;
    [ComponentType.Button]: ButtonComponent;
    [ComponentType.StringSelect]: StringSelectComponent;
    [ComponentType.UserSelect]: UserSelectComponent;
    [ComponentType.RoleSelect]: RoleSelectComponent;
    [ComponentType.MentionableSelect]: MentionableSelectComponent;
    [ComponentType.ChannelSelect]: ChannelSelectComponent;
    [ComponentType.Section]: SectionComponent;
    [ComponentType.TextDisplay]: TextDisplayComponent;
    [ComponentType.Thumbnail]: ThumbnailComponent;
    [ComponentType.MediaGallery]: MediaGalleryComponent;
    [ComponentType.File]: FileComponent;
    [ComponentType.Separator]: SeparatorComponent;
    [ComponentType.Container]: ContainerComponent;
    [ComponentType.Collapsible]: CollapsibleComponent;
    [ComponentType.OverflowMenu]: OverflowMenuComponent;
    [ComponentType.MenuActionItem]: MenuActionItemComponent;
  }

  /** Component class or union of classes matching the supplied payload. */
  export type Of<Raw extends APIMessageComponent> = Types[Raw['type']];

  /** Interactive components identified by a custom ID. */
  export type Interactive = Of<Extract<APIMessageComponent, { custom_id: string }>>;

  /**
   * Wraps a Discord payload in the matching component class. Unknown types fall back to
   * `BaseComponent`.
   */
  export function create<Raw extends APIMessageComponent>(client: Client, data: Raw): Of<Raw>;
  export function create(client: Client, data: APIMessageComponent): Component {
    switch (data.type) {
      case ComponentType.ActionRow:
        return new ActionRowComponent(client, data);
      case ComponentType.Button:
        return new ButtonComponent(client, data);
      case ComponentType.StringSelect:
        return new StringSelectComponent(client, data);
      case ComponentType.UserSelect:
        return new UserSelectComponent(client, data);
      case ComponentType.RoleSelect:
        return new RoleSelectComponent(client, data);
      case ComponentType.MentionableSelect:
        return new MentionableSelectComponent(client, data);
      case ComponentType.ChannelSelect:
        return new ChannelSelectComponent(client, data);
      case ComponentType.Section:
        return new SectionComponent(client, data);
      case ComponentType.TextDisplay:
        return new TextDisplayComponent(client, data);
      case ComponentType.Thumbnail:
        return new ThumbnailComponent(client, data);
      case ComponentType.MediaGallery:
        return new MediaGalleryComponent(client, data);
      case ComponentType.File:
        return new FileComponent(client, data);
      case ComponentType.Separator:
        return new SeparatorComponent(client, data);
      case ComponentType.Container:
        return new ContainerComponent(client, data);
      case ComponentType.Collapsible:
        return new CollapsibleComponent(client, data);
      case ComponentType.OverflowMenu:
        return new OverflowMenuComponent(client, data);
      case ComponentType.MenuActionItem:
        return new MenuActionItemComponent(client, data);
      // Keep unknown component types as raw components
      default:
        return new BaseComponent(client, data) as unknown as Component;
    }
  }

  function childrenOf(component: Component): readonly Component[] {
    switch (component.type) {
      case ComponentType.ActionRow:
      case ComponentType.Container:
        return component.components;
      case ComponentType.Section:
        return [...component.components, component.accessory];
      case ComponentType.Collapsible:
        return component.items.flatMap((item) => item.components);
      case ComponentType.OverflowMenu:
        return component.groups.flatMap((group) => group.components);
      default:
        return [];
    }
  }

  /** Finds the first component that matches, including nested components. */
  export function find<Found extends Component>(
    components: readonly Component[],
    predicate: (component: Component) => component is Found,
  ): Found | undefined;
  export function find(
    components: readonly Component[],
    predicate: (component: Component) => boolean,
  ): Component | undefined;
  export function find(
    components: readonly Component[],
    predicate: (component: Component) => boolean,
  ): Component | undefined {
    for (const component of components) {
      if (predicate(component)) return component;

      const nested = find(childrenOf(component), predicate);
      if (nested) return nested;
    }

    return undefined;
  }

  /** Finds a component by custom ID, including nested components. */
  export function resolve(components: readonly Component[], customId: string) {
    return find(
      components,
      (component): component is Interactive =>
        'customId' in component && component.customId === customId,
    );
  }
}
