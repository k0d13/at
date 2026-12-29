import type { ComponentInteraction, User } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace UserSelect {
  /** What `run` is given, for a menu to say with its own class. */
  export type Interaction<Self extends UserSelect> = SelectMenu.Interaction<Self>;

  /** The state `run` is given, for a menu to say with its own class. */
  export type State<Self extends UserSelect> = SelectMenu.State<Self>;
}

/**
 * A menu of users, giving `run` the users picked.
 *
 * @example
 * ```ts
 * class PickPlayers extends UserSelect {
 *   id = 'pick-players';
 *   override maxValues = 5;
 *
 *   async run(interaction: UserSelect.Interaction<PickPlayers>, players: User[]) {
 *     await interaction.update({ content: `Playing: ${players.join(', ')}`, components: [] });
 *   }
 * }
 * ```
 */
export abstract class UserSelect extends SelectMenu<
  User,
  SelectMenu.FilledOptions<SelectMenuDefaultValueType.User>
> {
  readonly type = ComponentType.UserSelect;

  '~values'({ values, resolved }: ComponentInteraction) {
    return values.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
