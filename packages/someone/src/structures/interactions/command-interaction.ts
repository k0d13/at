import type {
  APIApplicationCommandInteraction,
  APIModalInteractionResponseCallbackData,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { RepliableInteraction } from './repliable-interaction.js';

/** Properties shared by chat input and context menu command interactions. */
export abstract class CommandInteraction<
  Data extends APIApplicationCommandInteraction = APIApplicationCommandInteraction,
> extends RepliableInteraction<Data> {
  get commandId() {
    return this[' data'].data.id;
  }
  get commandName() {
    return this[' data'].data.name;
  }
  get commandType(): Data['data']['type'] {
    return this[' data'].data.type;
  }

  /** Opens a modal as the initial response. */
  async showModal(modal: Payload.Write<APIModalInteractionResponseCallbackData>) {
    await this[' respond'](() =>
      this.client.api.interactions.createModal(this.id, this.token, Payload.write(modal)),
    );
  }
}
