import { SomeoneError } from 'atsomeone';

/** The bot has no gateway session starts left for now. */
export class SessionLimitError extends SomeoneError {
  constructor(readonly data: { shardId: number; total: number; retryAfter: number }) {
    super(
      `Gateway session start limit reached. Retry in ${Math.ceil(data.retryAfter / 60_000)} min`,
    );
  }
}
