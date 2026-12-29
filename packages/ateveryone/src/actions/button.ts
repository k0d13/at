import type { ComponentInteraction, Payload } from 'atsomeone';
import {
  type APIButtonComponentWithCustomId,
  type APIMessageComponentEmoji,
  ButtonStyle,
  ComponentType,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace Button {
  /** What `run` is given, for a button to say with its own class. */
  export type Interaction<Self extends Button> = ComponentInteraction & BaseAction.Proof<Self>;

  /** The state `run` is given, for a button to say with its own class. */
  export type State<Self extends Button> = BaseAction.State<Self>;

  /** What `with` can change about one button. */
  export interface Options {
    /** Text on the button */
    label?: string;
    /** Emoji on the button */
    emoji?: Payload.Body<APIMessageComponentEmoji>;
    /** Colour of the button */
    style?: ButtonStyle;
    /** Show the button, but stop it from being clicked */
    disabled?: boolean;
  }
}

/**
 * A button that runs code when clicked.
 *
 * @example
 * ```ts
 * class HugBack extends Button {
 *   id = 'hug-back';
 *   label = 'Hug back';
 *   override state = { from: String };
 *
 *   async run(interaction: Button.Interaction<HugBack>, { from }: Button.State<HugBack>) {
 *     await interaction.update({ content: `<@${from}> and ${interaction.user} hug`, components: [] });
 *   }
 * }
 *
 * const button = HugBack.with({ from: interaction.user.id });
 * ```
 */
export abstract class Button extends BaseAction {
  abstract readonly label: string | undefined;
  readonly emoji: Button.Options['emoji'];

  /** Primary unless set. */
  readonly style: ButtonStyle = ButtonStyle.Primary;

  /**
   * This button for a message. The options are for when one differs from the rest.
   *
   * @throws If the custom id would be over 100 characters
   */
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

  /** Answer a click, with the state the button was sent with. */
  abstract run(interaction: ComponentInteraction, state: Record<string, unknown>): unknown;

  async '~handle'(interaction: ComponentInteraction) {
    await this.run(interaction, this['~state'](interaction.customId));
  }
}
