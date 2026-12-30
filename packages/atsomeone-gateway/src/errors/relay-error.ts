import { SomeoneError } from 'atsomeone';

/** The relay could not deliver an event. */
export class RelayError extends SomeoneError {
  constructor(
    readonly data: {
      event: string;
      host: string;
      attempts: number;
      status: number | undefined;
    },
    options?: ErrorOptions,
  ) {
    const reason = data.status === undefined ? 'was unreachable' : `returned HTTP ${data.status}`;
    super(`Failed to relay event "${data.event}". The endpoint ${reason}`, options);
  }
}
