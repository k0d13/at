import type { ChannelType } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { PartialEmoji } from '../emoji.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';

/** A forum channel where each post is a thread. */
export class GuildForumChannel<
  Type extends ChannelType.GuildForum | ChannelType.GuildMedia = ChannelType.GuildForum,
> extends GuildThreadedChannel<Type> {
  get availableTags() {
    return Payload.read(this['~data'].available_tags);
  }

  /** Emoji offered as the first reaction on every post, if set. */
  get defaultReactionEmoji() {
    const emoji = this['~data'].default_reaction_emoji;
    if (!emoji) return undefined;
    return new PartialEmoji(this.client, { id: emoji.emoji_id, name: emoji.emoji_name });
  }

  /** Default order of posts, or `undefined` if no moderator has chosen one. */
  get defaultSortOrder() {
    return this['~data'].default_sort_order ?? undefined;
  }

  /** Default layout of posts. Media channels do not have one. */
  get defaultForumLayout() {
    return this['~data'].default_forum_layout;
  }
}
