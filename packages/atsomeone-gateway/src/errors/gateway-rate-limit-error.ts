import { SomeoneError } from 'atsomeone';
import type { Snowflake } from 'discord-api-types/v10';

/** The guild's members were requested over the gateway too often. */
export class GatewayRateLimitError extends SomeoneError {
  constructor(readonly data: { guildId: Snowflake; retryAfter: number }) {
    super(
      `Requested the members of guild ${data.guildId} too often. Try again in ${Math.ceil(data.retryAfter / 1000)} seconds`,
    );
  }
}
