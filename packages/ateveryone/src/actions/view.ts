import {
  type Client,
  type ComponentInteraction,
  type Message,
  MessageFlagsBitField,
  PartialMessage,
  type PartialUser,
  RepliableInteraction,
  type TextChannel,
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
  /** What `render` is given second, for a view to say with its own class. */
  export type Interaction<Self extends View> = RepliableInteraction & BaseAction.Proof<Self>;

  /** The state `render` is given, for a view to say with its own class. */
  export type State<Self extends View> = BaseAction.State<Self>;

  /** What `render` gives, which is a message. */
  export type Rendered = Exclude<RepliableInteraction.ReplyOptions, string>;

  /** Somewhere to send a view with no interaction: a channel, or a user's direct messages. */
  export type Place = TextChannel | PartialUser;

  /** A view that can do without an interaction, as its `render` does not ask for one. */
  export type Standalone = View & { render(state: any): unknown };

  /** An update of a message, which a newer one can replace until it starts. */
  export interface Update {
    /** What to do once it is its turn, gone after that */
    edit: (() => Promise<Message | undefined>) | undefined;
    /** Everyone it is for waits for this */
    done: Promise<Message | undefined>;
  }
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
 *   async render({ tab }: View.State<Shop>) {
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
 * await Shop.send(interaction, { tab: 'cakes' });
 * ```
 */
export abstract class View extends BaseAction {
  static #made = 0;
  // By client, as Workers has one for each request, and those cannot wait on each other
  static readonly #updates = new WeakMap<Client, Map<string, View.Update>>();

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
   *
   * @returns The message, or nothing if `render` gave none
   */
  static async send<Self extends View>(
    this: new () => Self,
    interaction: View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  /**
   * Send the view to a channel or user, such as from an event or task.
   *
   * Only for a view whose `render` can do without an interaction.
   *
   * @returns The message, or nothing if `render` gave none
   */
  static async send<Self extends View.Standalone>(
    this: new () => Self,
    place: View.Place,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  static async send(
    this: new () => View,
    to: RepliableInteraction | View.Place,
    state: Record<string, unknown> = {},
  ) {
    const view = new this();
    if (to instanceof RepliableInteraction)
      return view['~show'](to, state, (message) => to.reply(message));

    const message = await view['~render'](state);
    return message && to.send(message);
  }

  /**
   * Show the view on the message this came from, such as after a pick from a menu.
   *
   * @returns The message, or nothing if `render` gave none
   */
  static async update<Self extends View>(
    this: new () => Self,
    interaction: UpdatableInteraction & View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  /**
   * Show the view on a message the bot sent before, such as when what it shows has changed.
   *
   * One at a time for each message, and a newer one replaces any still waiting. So it can be called as
   * often as things change, and the last always shows what is true by then.
   *
   * Only for a view whose `render` can do without an interaction.
   *
   * @returns The message, or nothing if `render` gave none
   */
  static async update<Self extends View.Standalone>(
    this: new () => Self,
    message: PartialMessage,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  static async update(
    this: new () => View,
    on: UpdatableInteraction | PartialMessage,
    state: Record<string, unknown> = {},
  ) {
    const view = new this();
    return on instanceof PartialMessage ? view['~edit'](on, state) : view['~update'](on, state);
  }

  /**
   * Make the message for this state.
   *
   * Leave `interaction` out if it is not needed, so that the view can be sent without one. To turn
   * someone away, answer them and return nothing.
   */
  abstract render(
    state: Record<string, unknown>,
    interaction: RepliableInteraction,
  ): View.Rendered | undefined | Promise<View.Rendered | undefined>;

  async '~handle'(interaction: ComponentInteraction) {
    const state = this['~state'](interaction.customId, 1);
    // Made again, as its text can be translated for whoever uses it
    const view = new (this.constructor as new () => this)();
    await view['~update'](interaction, state);
  }

  async '~update'(interaction: UpdatableInteraction, state: Record<string, unknown>) {
    return this['~show'](interaction, state, (message) =>
      interaction.update(this.#forEdit(message)),
    );
  }

  // Rendered once it is its turn, or an old one could arrive last and stay
  async '~edit'(message: PartialMessage, state: Record<string, unknown>) {
    const updates = View.#updates.get(message.client) ?? new Map<string, View.Update>();
    View.#updates.set(message.client, updates);

    const edit = async () => {
      const rendered = await this['~render'](state);
      return rendered && message.edit(this.#forEdit(rendered));
    };

    const last = updates.get(message.id);
    if (last?.edit) {
      last.edit = edit;
      return last.done;
    }

    const update: View.Update = { edit, done: Promise.resolve(undefined) };
    updates.set(message.id, update);
    update.done = (async () => {
      await last?.done.catch(() => {});
      const latest = update.edit;
      update.edit = undefined;

      try {
        return await latest?.();
      } finally {
        if (updates.get(message.id) === update) updates.delete(message.id);
      }
    })();
    return update.done;
  }

  async '~show'(
    interaction: RepliableInteraction,
    state: Record<string, unknown>,
    send: (message: View.Rendered) => Promise<Message>,
  ) {
    const message = await this['~render'](state, interaction);
    if (!message) return undefined;

    return interaction.responded ? interaction.editReply(this.#forEdit(message)) : send(message);
  }

  async '~render'(
    state: Record<string, unknown>,
    interaction?: RepliableInteraction,
  ): Promise<View.Rendered | undefined> {
    // Without one, only a view that does not ask for it can get here
    const rendered = await this.render(state, interaction!);
    // Given even if empty, or an edit would leave the old buttons there
    return rendered && { ...rendered, components: rendered.components ?? [] };
  }

  // These are only for a new message, which keeps them
  #forEdit(message: View.Rendered) {
    if (message.flags === undefined) return message;

    const flags = new MessageFlagsBitField(message.flags) //
      .remove(MessageFlags.Ephemeral, MessageFlags.SuppressNotifications);
    return { ...message, flags };
  }
}
