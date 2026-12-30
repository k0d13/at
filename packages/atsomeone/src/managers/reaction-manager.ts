import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type {
  APIPartialEmoji,
  APIReaction,
  GatewayMessageReactionAddDispatchData,
  GatewayMessageReactionRemoveDispatchData,
  RESTGetAPIChannelMessageReactionUsersQuery,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { type Emoji, PartialEmoji } from '#/structures/emoji.js';
import type { PartialMessage } from '#/structures/message.js';
import { Reaction } from '#/structures/reaction.js';
import type { User } from '#/structures/user.js';
import { BaseManager } from './base-manager.js';

export namespace ReactionManager {
  /** Pagination for users who reacted with an emoji. */
  export type UsersOptions = RESTGetAPIChannelMessageReactionUsersQuery;

  /** Discord payload for a reaction someone added. */
  export type Added = Pick<
    GatewayMessageReactionAddDispatchData,
    'emoji' | 'user_id' | 'burst' | 'burst_colors'
  >;

  /** Discord payload for a reaction someone removed. */
  export type Removed = Pick<
    GatewayMessageReactionRemoveDispatchData,
    'emoji' | 'user_id' | 'burst'
  >;
}

/**
 * Manages a message's reactions. Use `message.react` to add one. The gateway keeps `cache` current on
 * cached messages.
 */
export class ReactionManager extends BaseManager {
  readonly #message: PartialMessage;

  constructor(message: PartialMessage) {
    super(message.client);
    this.#message = message;
  }

  /** Reactions from the latest message data, keyed by emoji ID or Unicode character. */
  get cache(): ReadonlyCollection<string, Reaction> {
    return new Collection(
      this.#data
        .map((data) => new Reaction(this.client, data, this.#message))
        .map((reaction) => [reaction.id, reaction]),
    );
  }

  get #data() {
    return this.#message['~data'].reactions ?? [];
  }

  // Gateway events describe a single change, so work out the new counts from the known ones
  '~add'({ emoji, user_id, burst, burst_colors = [] }: ReactionManager.Added) {
    const isMe = user_id === this.client.user.id;
    const known = this.#find(emoji);
    // The message can be fetched after the bot reacts but before the event arrives
    if (isMe && (burst ? known?.me_burst : known?.me)) return;

    const { count_details: details = { burst: 0, normal: 0 } } = known ?? {};
    const reaction: APIReaction = {
      emoji,
      count: (known?.count ?? 0) + 1,
      count_details: {
        burst: details.burst + Number(burst),
        normal: details.normal + Number(!burst),
      },
      me: known?.me || (isMe && !burst),
      me_burst: known?.me_burst || (isMe && burst),
      burst_colors: known?.burst_colors.length ? known.burst_colors : burst_colors,
    };

    this.#replace(
      known
        ? this.#data.map((data) => (data === known ? reaction : data))
        : [...this.#data, reaction],
    );
  }

  '~remove'({ emoji, user_id, burst }: ReactionManager.Removed) {
    const isMe = user_id === this.client.user.id;
    const known = this.#find(emoji);
    if (!known || (isMe && !(burst ? known.me_burst : known.me))) return;
    if (known.count <= 1) return this['~removeAll'](emoji);

    const { count_details: details } = known;
    const reaction: APIReaction = {
      ...known,
      count: known.count - 1,
      count_details: {
        burst: details.burst - Number(burst),
        normal: details.normal - Number(!burst),
      },
      me: known.me && !(isMe && !burst),
      me_burst: known.me_burst && !(isMe && burst),
    };
    this.#replace(this.#data.map((data) => (data === known ? reaction : data)));
  }

  '~removeAll'(emoji?: APIPartialEmoji) {
    const known = emoji && this.#find(emoji);
    this.#replace(emoji ? this.#data.filter((data) => data !== known) : []);
  }

  /**
   * Fetches users who reacted with an emoji, keyed by user ID. Defaults to 25 users and supports up
   * to 100 per request.
   */
  async fetchUsers(emoji: Emoji.Resolvable, options: ReactionManager.UsersOptions = {}) {
    const { id, channelId } = this.#message;
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    const users = await this.client.api.channels //
      .getMessageReactions(channelId, id, identifier, options);
    return new Collection(users.map((data) => [data.id, this.client.users['~cache'].add(data)]));
  }

  /** Removes the bot's reaction or the specified user's reaction. */
  async remove(emoji: Emoji.Resolvable, user?: User.Resolvable) {
    const { id, channelId } = this.#message;
    const { channels } = this.client.api;
    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    if (!user) return channels.deleteOwnMessageReaction(channelId, id, identifier);

    const userId = Base['~resolveId'](user);
    await channels.deleteUserMessageReaction(channelId, id, identifier, userId);
  }

  /** Clears all reactions for one emoji, or all emojis when omitted. */
  async removeAll(emoji?: Emoji.Resolvable) {
    const { id, channelId } = this.#message;
    const { channels } = this.client.api;
    if (!emoji) return channels.deleteAllMessageReactions(channelId, id);

    const identifier = PartialEmoji['~resolveIdentifier'](emoji);
    await channels.deleteAllMessageReactionsForEmoji(channelId, id, identifier);
  }

  // Unicode emojis have no ID, so match them by name
  #find({ id, name }: APIPartialEmoji) {
    return this.#data.find(({ emoji }) =>
      id ? emoji.id === id : !emoji.id && emoji.name === name,
    );
  }

  // Always a new list, because older copies of the message share the current one
  #replace(reactions: APIReaction[]) {
    this.#message['~patch']({ reactions });
  }
}
