import type { ComponentInteraction, Payload } from 'bitzer';
import {
  type APIButtonComponentWithCustomId,
  type APIMessageComponentEmoji,
  ButtonStyle,
  ComponentType,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace Button {
  // What run is given, for a button to say with its own class
  export type Interaction<Self extends Button> = ComponentInteraction & BaseAction.Proof<Self>;
  export type State<Self extends Button> = BaseAction.State<Self>;

  export interface Options {
    label?: string;
    emoji?: Payload.Body<APIMessageComponentEmoji>;
    style?: ButtonStyle;
    disabled?: boolean;
  }
}

export abstract class Button extends BaseAction {
  abstract readonly label: string | undefined;
  readonly emoji: Button.Options['emoji'];
  readonly style: ButtonStyle = ButtonStyle.Primary;

  // This button for a message. The options are for when one differs from the rest
  static with<Self extends Button>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Button.Options>
  ): BaseAction.Sent<APIButtonComponentWithCustomId> {
    const button = new this();
    const { label, emoji, style } = button;

    return button['~send']<APIButtonComponentWithCustomId>({
      type: ComponentType.Button,
      style: style as APIButtonComponentWithCustomId['style'],
      label,
      emoji,
      ...(options as object),
      customId: button['~customId'](state),
    });
  }

  abstract run(interaction: ComponentInteraction, state: Record<string, unknown>): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    await this.run(interaction, this['~state'](interaction.customId));
  }
}
