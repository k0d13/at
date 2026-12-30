import {
  type ComponentInteraction,
  MessageFlagsBitField,
  type RepliableInteraction,
  type UpdatableInteraction,
} from 'atsomeone';
import {
  type APIButtonComponentWithCustomId,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} from 'discord-api-types/v10';
import { BaseAction } from './base-action.js';
import type { Button } from './button.js';

export namespace View {
  /** What `render` is given, for a view to say with its own class. */
  export type Interaction<Self extends View> = RepliableInteraction & BaseAction.Proof<Self>;

  /** The state `render` is given, for a view to say with its own class. */
  export type State<Self extends View> = BaseAction.State<Self>;

  /** What `render` gives, which is a message. */
  export type Rendered = Exclude<RepliableInteraction.ReplyOptions, string>;
}

/**
 * A message made from its state.
 *
 * Its buttons say what the state is next, and pressing one renders it again. The state is kept in the
 * buttons, so nothing is stored and they never run out. For a button that does something else, use a
 * `Button`.
 *
 * @example
 * ```ts
 * class Shop extends View {
 *   id = 'shop';
 *   override state = { tab: String };
 *
 *   async render(_: View.Interaction<Shop>, { tab }: View.State<Shop>) {
 *     const items = await stock.list(tab);
 *     return {
 *       content: items.join('\n'),
 *       components: [
 *         new ActionRowBuilder<ButtonBuilder>().addComponents(
 *           Shop.with({ tab: 'cakes' }, { label: 'Cakes' }),
 *           Shop.with({ tab: 'breads' }, { label: 'Breads' }),
 *         ),
 *       ],
 *     };
 *   }
 * }
 *
 * await Shop.reply(interaction, { tab: 'cakes' });
 * ```
 */
export abstract class View extends BaseAction {
  static #made = 0;

  /**
   * A button that shows the view with this state.
   *
   * @throws If the custom id would be over 100 characters
   */
  // Not that it extends View, or TypeScript would need the type of render to work out render
  static with<Self extends Pick<BaseAction, 'state'>>(
    this: new () => Self,
    state: BaseAction.State<Self>,
    options: Button.Options,
  ): BaseAction.Sent<APIButtonComponentWithCustomId> {
    const view = new this() as unknown as View;
    // Two buttons can have the same state, but Discord wants every id in a message to differ. This is
    // more than fit in one, and still only a byte
    View.#made = (View.#made + 1) % 256;

    return view['~send']<APIButtonComponentWithCustomId>({
      type: ComponentType.Button,
      style: ButtonStyle.Secondary,
      ...(options as object),
      customId: view['~customId'](state, [View.#made]),
    });
  }

  /**
   * Reply with the view, or edit the reply if there is one, such as after `deferReply`.
   */
  static async reply<Self extends View>(
    this: new () => Self,
    interaction: View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ) {
    await new this()['~show'](interaction, state ?? {}, (message) => interaction.reply(message));
  }

  /**
   * Show the view on the message this came from, such as after a pick from a menu.
   */
  static async update<Self extends View>(
    this: new () => Self,
    interaction: UpdatableInteraction & View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ) {
    await new this()['~update'](interaction, state ?? {});
  }

  /**
   * Make the message for this state.
   *
   * To turn someone away, answer them and return nothing.
   */
  abstract render(
    interaction: RepliableInteraction,
    state: Record<string, unknown>,
  ): View.Rendered | undefined | Promise<View.Rendered | undefined>;

  async '~handle'(interaction: ComponentInteraction) {
    const state = this['~state'](interaction.customId, 1);
    // Made again, as its text can be translated for whoever uses it
    const view = new (this.constructor as new () => this)();
    await view['~update'](interaction, state);
  }

  async '~update'(interaction: UpdatableInteraction, state: Record<string, unknown>) {
    await this['~show'](interaction, state, (message) =>
      interaction.update(this.#withoutEphemeral(message)),
    );
  }

  async '~show'(
    interaction: RepliableInteraction,
    state: Record<string, unknown>,
    send: (message: View.Rendered) => Promise<unknown>,
  ) {
    const rendered = await this.render(interaction, state);
    if (!rendered) return;

    // Given even if empty, or an edit would leave the old buttons there
    const message = { ...rendered, components: rendered.components ?? [] };

    if (interaction.responded) await interaction.editReply(this.#withoutEphemeral(message));
    else await send(message);
  }

  // Only a first reply can be made ephemeral, and it stays that way
  #withoutEphemeral(message: View.Rendered) {
    if (message.flags === undefined) return message;

    const flags = new MessageFlagsBitField(message.flags).remove(MessageFlags.Ephemeral);
    return { ...message, flags };
  }
}
