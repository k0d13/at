import type {
  APIApplicationCommandAutocompleteInteraction,
  APIApplicationCommandOptionChoice,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseInteraction } from './base-interaction.js';
import { CommandOptions } from './command-options.js';
import { Resolved } from './resolved.js';

/** A user typing an option of a command, which can only be answered with choices. */
export class AutocompleteInteraction extends BaseInteraction<APIApplicationCommandAutocompleteInteraction> {
  get commandId() {
    return this['~data'].data.id;
  }
  get commandName() {
    return this['~data'].data.name;
  }

  get options() {
    const { data } = this['~data'];
    const resolved = new Resolved(this.client, data.resolved, this.guild);
    return new CommandOptions(data.options ?? [], resolved);
  }

  /** Show choices for the option being typed. */
  async respond(choices: readonly Payload.Write<APIApplicationCommandOptionChoice>[]) {
    await this['~respond'](() =>
      this.client.api.interactions //
        .createAutocompleteResponse(this.id, this.token, {
          choices: choices.map((choice) => Payload.write(choice)),
        }),
    );
  }
}
