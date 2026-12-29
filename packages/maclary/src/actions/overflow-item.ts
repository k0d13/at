import type { ComponentInteraction, Payload } from 'bitzer';
import {
  type APIMenuActionItemComponentWithCustomId,
  type APIMessageComponentEmoji,
  ComponentType,
  MenuActionItemStyle,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace OverflowItem {
  // What run is given, for an item to say with its own class
  export type Interaction<Self extends OverflowItem> = ComponentInteraction &
    BaseAction.Proof<Self>;
  export type State<Self extends OverflowItem> = BaseAction.State<Self>;

  export interface Options {
    label?: string;
    description?: string;
    emoji?: Payload.Body<APIMessageComponentEmoji>;
    style?: MenuActionItemStyle;
    disabled?: boolean;
  }
}

// Something to pick from an overflow menu
export abstract class OverflowItem extends BaseAction {
  abstract readonly label: string;
  readonly description: string | undefined;
  readonly emoji: OverflowItem.Options['emoji'];
  readonly style: MenuActionItemStyle = MenuActionItemStyle.Default;

  // This item for a menu. The options are for when one differs from the rest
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

  abstract run(interaction: ComponentInteraction, state: Record<string, unknown>): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    await this.run(interaction, this['~state'](interaction.customId));
  }
}
