import type { UserCommandInteraction, User } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIContextMenuApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';

export namespace UserCommand {
  /** What `run` is given, for a command to say with its own class. */
  export type Interaction<Self extends UserCommand> = UserCommandInteraction &
    BaseCommand.Proof<Self>;
}

/** A command used by right clicking a user. */
export abstract class UserCommand extends BaseCommand {
  readonly type = ApplicationCommandType.User;

  toJSON(): RESTPostAPIContextMenuApplicationCommandsJSONBody {
    return { type: this.type, name: this.name, ...this['~settings'] };
  }

  /** Answer a use of the command on a user. */
  abstract run(interaction: UserCommandInteraction, user: User): unknown;

  async '~handle'(interaction: UserCommandInteraction) {
    await this.run(interaction, interaction.targetUser);
  }
}
