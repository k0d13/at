import {
  type APIInteraction,
  type APIPingInteraction,
  InteractionType,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { AutocompleteInteraction } from './autocomplete-interaction.js';
import { CommandInteraction } from './command-interaction.js';
import { ComponentInteraction } from './component-interaction.js';
import { ModalInteraction } from './modal-interaction.js';
import type { RepliableInteraction } from './repliable-interaction.js';

/** Any kind of interaction, which checking the type narrows down. */
export type Interaction = Interaction.Types[keyof Interaction.Types];

export namespace Interaction {
  /** Any interaction Discord sends, apart from a ping. */
  export type Data = Exclude<APIInteraction, APIPingInteraction>;

  /** The class for each type of interaction. */
  export interface Types {
    [InteractionType.ApplicationCommand]: CommandInteraction;
    [InteractionType.ApplicationCommandAutocomplete]: AutocompleteInteraction;
    [InteractionType.MessageComponent]: ComponentInteraction;
    [InteractionType.ModalSubmit]: ModalInteraction;
  }

  /** The class for some of Discord's data, or each class if it could be several. */
  export type Of<Raw extends Data> = Types[Raw['type']];

  /** Not autocomplete, which can only be sent choices. */
  export type Repliable = Extract<Interaction, RepliableInteraction>;

  /**
   * Make the class for an interaction as Discord sent it.
   *
   * @throws If it is of a type `atsomeone` does not know, as there is no way to answer it
   */
  export function create<Raw extends Data>(client: Client, data: Raw): Of<Raw>;
  export function create(client: Client, data: Data): Interaction {
    switch (data.type) {
      case InteractionType.ApplicationCommand:
        return new CommandInteraction(client, data);
      case InteractionType.ApplicationCommandAutocomplete:
        return new AutocompleteInteraction(client, data);
      case InteractionType.MessageComponent:
        return new ComponentInteraction(client, data);
      case InteractionType.ModalSubmit:
        return new ModalInteraction(client, data);
      // A type from after this was written, which there is no way to answer
      default:
        throw new Error(`Unknown interaction type ${(data as Data).type}`);
    }
  }
}
