import { SomeoneError } from 'atsomeone';

/** The gateway lacks an intent that a feature needs. */
export class MissingIntentError extends SomeoneError {
  constructor(readonly data: { feature: string; intent: string; intents: number }) {
    super(`${data.feature} requires the ${data.intent} intent on Gateway`);
  }
}
