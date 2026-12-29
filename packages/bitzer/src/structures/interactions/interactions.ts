import { InteractionType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { AutocompleteInteraction } from './autocomplete-interaction.js';
import { CommandInteraction } from './command-interaction.js';
import { ComponentInteraction } from './component-interaction.js';
import type { Interaction } from './interaction.js';
import { ModalInteraction } from './modal-interaction.js';

// The class for each type of interaction, for plugins to make them with
export const interactions = {
  [InteractionType.ApplicationCommand]: CommandInteraction,
  [InteractionType.ApplicationCommandAutocomplete]: AutocompleteInteraction,
  [InteractionType.MessageComponent]: ComponentInteraction,
  [InteractionType.ModalSubmit]: ModalInteraction,
} as Record<Interaction.Data['type'], new (client: Client, data: Interaction.Data) => Interaction>;
