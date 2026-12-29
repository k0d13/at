// Only types, for action rows from `@discordjs/builders` to take actions. Import it once, anywhere in
// a bot.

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
