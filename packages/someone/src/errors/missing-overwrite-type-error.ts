import type { Snowflake } from 'discord-api-types/v10';
import { SomeoneError } from './someone-error.js';

/** A permission overwrite was given an ID without saying whether it is a role or a member. */
export class MissingOverwriteTypeError extends SomeoneError {
  constructor(readonly data: { channelId: Snowflake; targetId: Snowflake }) {
    super(
      `The permission overwrite for ${data.targetId} needs a type, as it could be a role or a member`,
    );
  }
}
