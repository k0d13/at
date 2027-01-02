import type { MessageComponentInteraction, Payload } from 'atsomeone';
import {
  type APIButtonComponentWithCustomId,
  type APIMessageComponentEmoji,
  ButtonStyle,
  ComponentType,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';

export namespace Button {
  /** Interaction passed to `run`, including properties guaranteed by middleware. */
  export type Interaction<Self extends Button> = MessageComponentInteraction &
    BaseAction.Proof<Self>;

  /** State passed to `run`, inferred from the action's `state` declaration. */
  export type State<Self extends Button> = BaseAction.State<Self>;

  /** Overrides for a single button created with `Button.with`. */
  export interface Options {
    /** Button label. */
    label?: string;
    /** Emoji displayed on the button. */
    emoji?: Payload.Write<APIMessageComponentEmoji>;
    /** Button style. */
    style?: ButtonStyle;
    /** Displays the button without accepting clicks. */
    disabled?: boolean;
  }
}

/**
 * A button with a click handler and optional typed state.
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

  /** Defaults to `ButtonStyle.Primary`. */
  readonly style: ButtonStyle = ButtonStyle.Primary;

  /**
   * Creates a button with the supplied state and optional display overrides.
   *
   * @throws If the custom ID exceeds 100 characters.
   */
  static with<Self extends Button>(
    this: new () => Self,
    ...[state, options]: BaseAction.With<Self, Button.Options>
  ): BaseAction.Sent<APIButtonComponentWithCustomId> {
    const button = new this();
    const { label, emoji, style } = button;

    return button[' send']<APIButtonComponentWithCustomId>({
      type: ComponentType.Button,
      style: style as APIButtonComponentWithCustomId['style'],
      label,
      emoji,
      ...(options as object),
      customId: button[' customId'](state),
    });
  }

  /** Handles a click with the state encoded in the button. */
  abstract run(interaction: MessageComponentInteraction, state: Record<string, unknown>): unknown;

  async ' handle'(interaction: MessageComponentInteraction) {
    await this.run(interaction, this[' state'](interaction.customId));
  }
}
