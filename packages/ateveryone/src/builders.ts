// Import this module once to let @discordjs/builders action rows accept actions. The augmentation
// only affects types

import type { AnyComponentBuilder, RestOrArray } from '@discordjs/builders';
import type { APIComponentInMessageActionRow } from 'discord-api-types/v10';
import type { BaseAction } from './actions/base-action.js';

declare module '@discordjs/builders' {
  interface ActionRowBuilder<ComponentType extends AnyComponentBuilder> {
    addComponents(
      ...components: RestOrArray<ComponentType | BaseAction.Sent<APIComponentInMessageActionRow>>
    ): this;
    setComponents(
      ...components: RestOrArray<ComponentType | BaseAction.Sent<APIComponentInMessageActionRow>>
    ): this;
  }
}
