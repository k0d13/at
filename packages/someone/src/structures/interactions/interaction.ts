import {
  type APIApplicationCommandInteraction,
  type APIChatInputApplicationCommandInteraction,
  type APIInteraction,
  type APIMessageApplicationCommandInteraction,
  type APIPingInteraction,
  type APIUserApplicationCommandInteraction,
  ApplicationCommandType,
  InteractionType,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { UnknownCommandError } from '#/errors/unknown-command-error.js';
import { UnknownInteractionError } from '#/errors/unknown-interaction-error.js';
import { AutocompleteInteraction } from './autocomplete-interaction.js';
import { ChatInputCommandInteraction } from './chat-input-command-interaction.js';
import { MessageCommandInteraction } from './message-command-interaction.js';
import { MessageComponentInteraction } from './message-component-interaction.js';
import { ModalSubmitInteraction } from './modal-submit-interaction.js';
import type { RepliableInteraction } from './repliable-interaction.js';
import { UserCommandInteraction } from './user-command-interaction.js';

/** Union of interaction classes. Check the interaction type to narrow the result. */
export type Interaction = Interaction.Types[keyof Interaction.Types];

export namespace Interaction {
  /** Discord interaction payload excluding endpoint verification pings. */
  export type Data = Exclude<APIInteraction, APIPingInteraction>;

  /** Chat input or context menu command interaction. */
  export type Command =
    | ChatInputCommandInteraction
    | UserCommandInteraction
    | MessageCommandInteraction;

  /** Maps each interaction type to its class. */
  export interface Types {
    [InteractionType.ApplicationCommand]: Command;
    [InteractionType.ApplicationCommandAutocomplete]: AutocompleteInteraction;
    [InteractionType.MessageComponent]: MessageComponentInteraction;
    [InteractionType.ModalSubmit]: ModalSubmitInteraction;
  }

  /** Interaction class or union of classes matching the supplied payload. */
  export type Of<Raw extends Data> = Types[Raw['type']];

  /** Interaction types that support replies. Autocomplete accepts only choices. */
  export type Repliable = Extract<Interaction, RepliableInteraction>;

  /**
   * Creates the interaction class matching a Discord payload.
   *
   * @throws If the interaction or command type is unsupported.
   */
  export function create<Raw extends Data>(client: Client, data: Raw): Of<Raw>;
  export function create(client: Client, data: Data): Interaction {
    switch (data.type) {
      case InteractionType.ApplicationCommand:
        return createCommand(client, data);
      case InteractionType.ApplicationCommandAutocomplete:
        return new AutocompleteInteraction(client, data);
      case InteractionType.MessageComponent:
        return new MessageComponentInteraction(client, data);
      case InteractionType.ModalSubmit:
        return new ModalSubmitInteraction(client, data);
      // Unknown interaction types have no supported response
      default:
        throw new UnknownInteractionError({
          interactionId: (data as Data).id,
          type: (data as Data).type,
        });
    }
  }

  // TypeScript cannot narrow the outer interaction using the nested command type
  function createCommand(client: Client, data: APIApplicationCommandInteraction): Command {
    switch (data.data.type) {
      case ApplicationCommandType.ChatInput:
        return new ChatInputCommandInteraction(
          client,
          data as APIChatInputApplicationCommandInteraction,
        );
      case ApplicationCommandType.User:
        return new UserCommandInteraction(client, data as APIUserApplicationCommandInteraction);
      case ApplicationCommandType.Message:
        return new MessageCommandInteraction(
          client,
          data as APIMessageApplicationCommandInteraction,
        );
      default:
        throw new UnknownCommandError({
          interactionId: data.id,
          name: data.data.name,
          type: data.data.type,
        });
    }
  }
}
