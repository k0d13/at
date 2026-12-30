import type { MessageCommandInteraction, Message } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIContextMenuApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';

export namespace MessageCommand {
  /** What `run` is given, for a command to say with its own class. */
  export type Interaction<Self extends MessageCommand> = MessageCommandInteraction &
    BaseCommand.Proof<Self>;
}

/** A command used by right clicking a message. */
export abstract class MessageCommand extends BaseCommand {
  readonly type = ApplicationCommandType.Message;

  toJSON(): RESTPostAPIContextMenuApplicationCommandsJSONBody {
    return { type: this.type, name: this.name, ...this['~settings'] };
  }

  /** Answer a use of the command on a message. */
  abstract run(interaction: MessageCommandInteraction, message: Message): unknown;

  async '~handle'(interaction: MessageCommandInteraction) {
    await this.run(interaction, interaction.targetMessage);
  }
}
