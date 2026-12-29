import { type APIMessageComponent, ComponentType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { ActionRowComponent } from './action-row-component.js';
import { ButtonComponent } from './button-component.js';
import { ChannelSelectComponent } from './channel-select-component.js';
import { CollapsibleComponent } from './collapsible-component.js';
import { Component } from './component.js';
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

export namespace Components {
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

  // The class for some of Discord's data, or each class if it could be several
  export type Of<T extends APIMessageComponent> = Types[T['type']];

  // Ones a user can use, so an interaction can be for
  export type Interactive = Of<Extract<APIMessageComponent, { custom_id: string }>>;
}

export class Components extends null {
  static create<T extends APIMessageComponent>(client: Client, data: T): Components.Of<T>;

  static create(client: Client, data: APIMessageComponent): Component {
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
      default:
        return new Component(client, data);
    }
  }

  // However deep it is
  static resolve(
    components: readonly Component[],
    customId: string,
  ): Components.Interactive | undefined {
    for (const component of components) {
      if ('customId' in component && component.customId === customId) {
        return component as Components.Interactive;
      }

      const nested = this.resolve(component['~children'], customId);
      if (nested) return nested;
    }

    return undefined;
  }
}
