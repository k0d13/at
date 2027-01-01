import type { MessageComponentInteraction, Payload } from 'atsomeone';
import {
  type APIMenuActionItemComponentWithCustomId,
  type APIMessageComponentEmoji,
  ComponentType,
  MenuActionItemStyle,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace OverflowItem {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends OverflowItem> = MessageComponentInteraction &
    BaseAction.Proof<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends OverflowItem> = BaseAction.State<Self>;

  /** Overrides for one overflow menu item. */
  export interface Options {
    /** Menu item label. */
    label?: string;
    /** Secondary text displayed below the label. */
    description?: string;
    /** Emoji displayed beside the label. */
    emoji?: Payload.Write<APIMessageComponentEmoji>;
    /** Visual style of the menu item. */
    style?: MenuActionItemStyle;
    /** Displays the item without allowing selection. */
    disabled?: boolean;
  }
}

/** An action in an overflow menu. Discord's preview may be unavailable to some bots. */
export abstract class OverflowItem extends BaseAction {
  abstract readonly label: string;
  readonly description: string | undefined;
  readonly emoji: OverflowItem.Options['emoji'];
  readonly style: MenuActionItemStyle = MenuActionItemStyle.Default;

  /**
   * Creates an overflow menu item with state and optional display overrides.
   *
   * @throws If the custom ID exceeds 100 characters.
   */
  static with<Self extends OverflowItem>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, OverflowItem.Options>
  ): BaseAction.Sent<APIMenuActionItemComponentWithCustomId> {
    const item = new this();
    const { label, description, emoji, style } = item;

    return item['~send']<APIMenuActionItemComponentWithCustomId>({
      type: ComponentType.MenuActionItem,
      style: style as APIMenuActionItemComponentWithCustomId['style'],
      label,
      description,
      emoji,
      ...(options as object),
      customId: item['~customId'](state),
    });
  }

  /** Handles selection with the state encoded in the item. */
  abstract run(interaction: MessageComponentInteraction, state: Record<string, unknown>): unknown;

  async '~handle'(interaction: MessageComponentInteraction) {
    await this.run(interaction, this['~state'](interaction.customId));
  }
}
