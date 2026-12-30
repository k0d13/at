export namespace EventEmitter {
  /** Listener arguments keyed by event name. */
  export type Events = Record<string, unknown[]>;

  /** Receives the event arguments. The emitter awaits any promise the listener returns. */
  export type Listener<Args extends unknown[]> = (...args: Args) => unknown;
}

/** Dispatches events and waits for all listeners to finish. */
export class EventEmitter<Events extends EventEmitter.Events> {
  // Each value indicates whether the listener runs only once
  readonly #listeners = new Map<string, Map<EventEmitter.Listener<any>, boolean>>();

  /**
   * Registers a listener for every occurrence of the event. Registering the same listener twice has
   * no effect.
   */
  on<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, false);
  }

  /** Registers a listener for the next occurrence of the event only. */
  once<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, true);
  }

  /** Removes a listener from the event. */
  off<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#listeners.get(event)?.delete(listener);
  }

  /** Returns the number of listeners registered for the event. */
  listenerCount(event: keyof Events & string) {
    return this.#listeners.get(event)?.size ?? 0;
  }

  /**
   * Calls all listeners for the event and waits for them to finish. An `error` event without
   * listeners throws its error, as in Node.js.
   *
   * @throws The listener error if one fails, or an `AggregateError` if several fail.
   */
  async emit<Name extends keyof Events & string>(
    event: Name,
    ...args: Events[Name]
  ): Promise<void> {
    const listeners = this.#listeners.get(event);
    if (!listeners?.size) {
      if (event === 'error') throw args[0];
      return;
    }

    // Snapshot listeners so additions during dispatch wait for the next event
    const calls = [...listeners].map(async ([listener, once]) => {
      if (once) listeners.delete(listener);
      await listener(...args);
    });

    const results = await Promise.allSettled(calls);
    const errors = results
      .filter((result) => result.status === 'rejected')
      .map((result) => result.reason);
    if (errors.length > 1)
      throw new AggregateError(errors, `${errors.length} listeners failed for event "${event}"`);
    if (errors.length) throw errors[0];
  }

  #add(event: string, listener: EventEmitter.Listener<any>, once: boolean) {
    let listeners = this.#listeners.get(event);
    if (!listeners) this.#listeners.set(event, (listeners = new Map()));
    listeners.set(listener, once);
  }
}
