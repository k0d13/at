import {
  type Client,
  type MessageComponentInteraction,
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
  /** Interaction passed as the second argument to `render`, including middleware guarantees. */
  export type Interaction<Self extends View> = RepliableInteraction & BaseAction.Proof<Self>;

  /** State passed to `render`, inferred from the view's `state` declaration. */
  export type State<Self extends View> = BaseAction.State<Self>;

  /** Message options returned by `render`. */
  export type Rendered = Exclude<RepliableInteraction.ReplyOptions, string>;

  /** A text channel or user that can receive a view outside an interaction. */
  export type Place = TextChannel | PartialUser;

  /** A view whose `render` method needs only state. */
  export type Standalone = View & { render(state: any): unknown };

  /** Pending message edit that can be replaced until execution starts. */
  export interface Update {
    /** Latest queued edit. Cleared when the edit starts. */
    edit: (() => Promise<Message | undefined>) | undefined;
    /** Shared result for callers waiting on this edit. */
    done: Promise<Message | undefined>;
  }
}

/**
 * A Discord message rendered from state.
 *
 * Each view button carries the state for the next render. A click renders that state on the same
 * message, even after a restart. For side effects such as a purchase, use a separate `Button`
 * handler and refresh the view with `update`.
 *
 * @example
 * ```ts
 * class Shop extends View {
 *   id = 'shop';
 *   override state = { tab: ['cakes', 'breads'] as const };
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
  // Scope queues to the client because Workers requests cannot await each other's work
  static readonly #updates = new WeakMap<Client, Map<string, View.Update>>();

  /**
   * Creates a button that renders this view with the supplied state when clicked.
   *
   * @throws If the custom ID exceeds 100 characters.
   */
  // Pick avoids making the type of `render` depend on itself
  static with<Self extends Pick<BaseAction, 'state'>>(
    this: new () => Self,
    state: BaseAction.State<Self>,
    options: Button.Options,
  ): BaseAction.Sent<APIButtonComponentWithCustomId> {
    const view = new this() as unknown as View;
    // Discord requires unique custom IDs even for buttons with identical state. A message fits
    // fewer than 256 buttons, so one byte is enough
    View.#made = (View.#made + 1) % 256;

    return view['~send']<APIButtonComponentWithCustomId>({
      type: ComponentType.Button,
      style: ButtonStyle.Secondary,
      ...(options as object),
      customId: view['~customId'](state, [View.#made]),
    });
  }

  /**
   * Replies with the view or edits an existing reply, including a deferred reply.
   *
   * @returns The message, or `undefined` if `render` returns nothing.
   */
  static async send<Self extends View>(
    this: new () => Self,
    interaction: View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  /**
   * Sends the view to a text channel or user. Requires a `render` method that works without an
   * interaction.
   *
   * @returns The message, or `undefined` if `render` returns nothing.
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
   * Updates the message that triggered the interaction with the newly rendered view.
   *
   * @returns The message, or `undefined` if `render` returns nothing.
   */
  static async update<Self extends View>(
    this: new () => Self,
    interaction: UpdatableInteraction & View.Interaction<Self>,
    ...[state]: BaseAction.With<Self, never>
  ): Promise<Message | undefined>;
  /**
   * Refreshes a message previously sent by the bot. Requires a view that renders without an
   * interaction.
   *
   * The client processes one edit per message at a time. A newer update replaces any edit still
   * waiting to start.
   *
   * @returns The message, or `undefined` if `render` returns nothing.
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
   * Builds the message for the supplied state.
   *
   * Omit the interaction parameter to support sends and updates outside interactions. To deny
   * access, reply to the caller and return nothing so the original message stays unchanged.
   */
  abstract render(
    state: Record<string, unknown>,
    interaction: RepliableInteraction,
  ): View.Rendered | undefined | Promise<View.Rendered | undefined>;

  async '~handle'(interaction: MessageComponentInteraction) {
    const state = this['~state'](interaction.customId, 1);
    // Recreate the view so its text uses the current user's locale
    const view = new (this.constructor as new () => this)();
    await view['~update'](interaction, state);
  }

  async '~update'(interaction: UpdatableInteraction, state: Record<string, unknown>) {
    return this['~show'](interaction, state, (message) =>
      interaction.update(this.#forEdit(message)),
    );
  }

  // Render inside the queue so a slower, older render cannot overwrite a newer one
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
    // Only views that can render without an interaction reach this call with `undefined`
    const rendered = await this.render(state, interaction!);
    // Send an empty list to clear old buttons on edits
    return rendered && { ...rendered, components: rendered.components ?? [] };
  }

  #forEdit({ flags, ...message }: View.Rendered) {
    return {
      // Discord adds new files to the old ones unless this lists which to keep
      attachments: message.files?.map(({ name }, id) => ({ id, filename: name })),
      ...message,
      // Ephemeral and SuppressNotifications apply only when creating a message
      flags:
        flags === undefined
          ? undefined
          : new MessageFlagsBitField(flags) //
              .remove(MessageFlags.Ephemeral, MessageFlags.SuppressNotifications),
    };
  }
}
