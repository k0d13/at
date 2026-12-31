import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** Standard Discord stickers cannot be changed. */
export class StandardStickerError extends SomeoneError {
  constructor(readonly data: { stickerId: Snowflake; name: string }) {
    super(`Cannot change standard Discord sticker ${data.stickerId}`);
  }
}
