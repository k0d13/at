import type { ComponentInteraction, Payload } from 'atsomeone';
import {
  type APIMenuActionItemComponentWithCustomId,
  type APIMessageComponentEmoji,
  ComponentType,
  MenuActionItemStyle,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace OverflowItem {
  /** What `run` is given, for an item to say with its own class. */
  export type Interaction<Self extends OverflowItem> = ComponentInteraction &
    BaseAction.Proof<Self>;

  /** The state `run` is given, for an item to say with its own class. */
  export type State<Self extends OverflowItem> = BaseAction.State<Self>;

  /** What `with` can change about one item. */
  export interface Options {
    /** Text of the item */
    label?: string;
    /** Second line of text under the label */
    description?: string;
    /** Emoji on the item */
    emoji?: Payload.Body<APIMessageComponentEmoji>;
    /** Look of the item */
    style?: MenuActionItemStyle;
    /** Show the item, but stop it from being picked */
    disabled?: boolean;
  }
}

/**
 * Something to pick from an overflow menu.
 *
 * Discord has these in preview, so a bot may not be able to send them yet.
 */
export abstract class OverflowItem extends BaseAction {
  abstract readonly label: string;
  readonly description: string | undefined;
  readonly emoji: OverflowItem.Options['emoji'];
  readonly style: MenuActionItemStyle = MenuActionItemStyle.Default;

  /**
   * This item for a menu. The options are for when one differs from the rest.
   *
   * @throws If the custom id would be over 100 characters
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

  /** Answer the item being picked, with the state it was sent with. */
  abstract run(interaction: ComponentInteraction, state: Record<string, unknown>): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    await this.run(interaction, this['~state'](interaction.customId));
  }
}
