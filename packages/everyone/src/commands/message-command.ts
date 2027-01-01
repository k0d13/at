import type { MessageCommandInteraction, Message } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIContextMenuApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';

export namespace MessageCommand {
  /** Interaction passed to `run`, including properties guaranteed by middleware and `contexts`. */
  export type Interaction<Self extends MessageCommand> = MessageCommandInteraction &
    BaseCommand.Proof<Self>;
}

/** A command in a message's context menu. */
export abstract class MessageCommand extends BaseCommand {
  readonly type = ApplicationCommandType.Message;

  toJSON(): RESTPostAPIContextMenuApplicationCommandsJSONBody {
    return { type: this.type, name: this.name, ...this['~settings'] };
  }

  /** Handles the command with the selected message. */
  abstract run(interaction: MessageCommandInteraction, message: Message): unknown;

  async '~handle'(interaction: MessageCommandInteraction) {
    await this.run(interaction, interaction.targetMessage);
  }
}
