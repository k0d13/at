import { SomeoneError } from 'atsomeone';
import type { Snowflake } from 'discord-api-types/v10';

/** No shard in this process is connected for the guild. */
export class GuildNotConnectedError extends SomeoneError {
  constructor(readonly data: { guildId: Snowflake; request: string }) {
    super(`The gateway is not connected for guild ${data.guildId} in this process`);
  }
}
