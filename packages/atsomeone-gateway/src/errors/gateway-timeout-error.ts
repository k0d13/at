import { SomeoneError } from 'atsomeone';
import type { Snowflake } from 'discord-api-types/v10';

/** Discord did not answer a gateway request in time. */
export class GatewayTimeoutError extends SomeoneError {
  constructor(readonly data: { guildId: Snowflake; request: string; waited: number }) {
    super(`Discord did not answer the gateway request for guild ${data.guildId} in time`);
  }
}
