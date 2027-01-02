import type { APIReaction } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { ReactionManager } from '#/managers/reaction-manager.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';
import type { PartialMessage } from './message.js';
import type { User } from './user.js';

/** Reactions to a message with one emoji. */
export class Reaction extends Base<APIReaction> {
  readonly message: PartialMessage;
  readonly emoji: PartialEmoji;

  constructor(client: Client, data: APIReaction, message: PartialMessage) {
    super(client, data);
    this.message = message;
    this.emoji = new PartialEmoji(client, data.emoji);
  }

  /** Emoji ID, or the character itself for a Unicode emoji. */
  get id() {
    const { id, name } = this[' data'].emoji;
    return id ?? name ?? '';
  }
  override toString() {
    return this.emoji.toString();
  }

  get count() {
    return this[' data'].count;
  }

  /** Whether the bot reacted with this emoji. */
  get me() {
    return this[' data'].me;
  }

  /** Number of normal reactions and super reactions, which Discord calls burst reactions. */
  get countDetails() {
    return Payload.read(this[' data'].count_details);
  }

  /** Whether the bot super reacted with this emoji. */
  get meBurst() {
    return this[' data'].me_burst;
  }

  /** Hex colours of the super reaction. */
  get burstColors() {
    return this[' data'].burst_colors;
  }

  /**
   * Fetches users who reacted with this emoji, keyed by user ID. Defaults to 25 users and supports
   * up to 100 per request.
   */
  async fetchUsers(options?: ReactionManager.UsersOptions) {
    return this.message.reactions.fetchUsers(this.emoji, options);
  }

  /** Removes the bot's reaction or the specified user's reaction. */
  async remove(user?: User.Resolvable) {
    await this.message.reactions.remove(this.emoji, user);
  }

  /** Clears everyone's reactions with this emoji. */
  async removeAll() {
    await this.message.reactions.removeAll(this.emoji);
  }
}
