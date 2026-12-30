import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** The emoji has no known guild or application to fetch it from. */
export class UnknownEmojiOwnerError extends SomeoneError {
  constructor(readonly data: { emojiId: Snowflake; name: string | null }) {
    super(`Cannot fetch emoji ${data.emojiId} without its guild or application`);
  }
}
