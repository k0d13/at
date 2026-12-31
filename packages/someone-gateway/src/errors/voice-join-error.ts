import { SomeoneError } from 'atsomeone';
import type { Snowflake } from 'discord-api-types/v10';

/** The bot could not join the voice channel. */
export class VoiceJoinError extends SomeoneError {
  constructor(
    readonly data: {
      guildId: Snowflake;
      channelId: Snowflake;
      state: string;
      isRefused: boolean;
    },
    options?: ErrorOptions,
  ) {
    const hint = '. Check that the bot has View Channel and Connect permissions';
    super(`Could not join voice channel ${data.channelId}${data.isRefused ? hint : ''}`, options);
  }
}
