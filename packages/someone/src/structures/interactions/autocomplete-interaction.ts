import type {
  APIApplicationCommandAutocompleteInteraction,
  APIApplicationCommandOptionChoice,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseInteraction } from './base-interaction.js';
import { CommandOptions } from './command-options.js';
import { Resolved } from './resolved.js';

/** A command option autocomplete request. Respond with suggested choices. */
export class AutocompleteInteraction extends BaseInteraction<APIApplicationCommandAutocompleteInteraction> {
  readonly #resolved: Resolved;

  constructor(client: Client, data: APIApplicationCommandAutocompleteInteraction) {
    super(client, data);
    this.#resolved = new Resolved(client, data.data.resolved, this.guild);
  }

  get commandId() {
    return this[' data'].data.id;
  }
  get commandName() {
    return this[' data'].data.name;
  }

  get options() {
    return new CommandOptions(this[' data'].data.options ?? [], this.#resolved);
  }

  /** Sends suggestions for the focused command option. */
  async respond(choices: readonly Payload.Write<APIApplicationCommandOptionChoice>[]) {
    await this[' respond'](() =>
      this.client.api.interactions //
        .createAutocompleteResponse(this.id, this.token, {
          choices: choices.map((choice) => Payload.write(choice)),
        }),
    );
  }
}
