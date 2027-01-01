import type { MessageComponentInteraction, User } from 'atsomeone';
import { ComponentType, type SelectMenuDefaultValueType } from 'discord-api-types/v10';
import { SelectMenu } from './select-menu.js';

export namespace UserSelect {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends UserSelect> = SelectMenu.Interaction<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends UserSelect> = SelectMenu.State<Self>;
}

/**
 * Passes the selected users to `run`.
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
  SelectMenu.ResourceOptions<SelectMenuDefaultValueType.User, User.Resolvable>
> {
  readonly type = ComponentType.UserSelect;

  '~values'({ values, resolved }: MessageComponentInteraction) {
    return values.map((id) => resolved.user(id)).filter((user) => user !== undefined);
  }
}
