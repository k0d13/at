import type { UserCommandInteraction, User } from 'atsomeone';
import {
  ApplicationCommandType,
  type RESTPostAPIContextMenuApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import { BaseCommand } from './base-command.js';

export namespace UserCommand {
  /** Interaction passed to `run`, including properties guaranteed by middleware and `contexts`. */
  export type Interaction<Self extends UserCommand> = UserCommandInteraction &
    BaseCommand.Proof<Self>;
}

/** A command in a user's context menu. */
export abstract class UserCommand extends BaseCommand {
  readonly type = ApplicationCommandType.User;

  toJSON(): RESTPostAPIContextMenuApplicationCommandsJSONBody {
    return { type: this.type, name: this.name, ...this['~settings'] };
  }

  /** Handles the command with the selected user. */
  abstract run(interaction: UserCommandInteraction, user: User): unknown;

  async '~handle'(interaction: UserCommandInteraction) {
    await this.run(interaction, interaction.targetUser);
  }
}
