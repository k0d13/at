export namespace EventEmitter {
  /** The arguments of each event, by name. */
  export type Events = Record<string, unknown[]>;

  /** Called with the arguments of an event, and awaited if it returns a promise. */
  export type Listener<Args extends unknown[]> = (...args: Args) => unknown;
}

/** Calls listeners for events, and waits for them to finish. */
export class EventEmitter<Events extends EventEmitter.Events> {
  // Each listener against whether it is removed after its first call
  readonly #listeners = new Map<string, Map<EventEmitter.Listener<any>, boolean>>();

  /** Call a listener on every one of an event. Adding it again does not call it twice. */
  on<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, false);
  }

  /** Call a listener on the next one of an event only. */
  once<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, true);
  }

  /** Remove a listener. */
  off<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#listeners.get(event)?.delete(listener);
  }

  /** Count the listeners of an event. */
  listenerCount(event: keyof Events & string) {
    return this.#listeners.get(event)?.size ?? 0;
  }

  /**
   * Call every listener of an event, and wait for all of them.
   *
   * @throws If a listener threw, or an `AggregateError` if several did
   */
  async emit<Name extends keyof Events & string>(
    event: Name,
    ...args: Events[Name]
  ): Promise<void> {
    const listeners = this.#listeners.get(event);
    if (!listeners) return;

    // Copied, so a listener added during the event waits for the next one
    const calls = [...listeners].map(async ([listener, once]) => {
      if (once) listeners.delete(listener);
      await listener(...args);
    });

    const results = await Promise.allSettled(calls);
    const errors = results
      .filter((result) => result.status === 'rejected')
      .map((result) => result.reason);
    if (errors.length > 1) throw new AggregateError(errors, `Several ${event} listeners threw`);
    if (errors.length) throw errors[0];
  }

  #add(event: string, listener: EventEmitter.Listener<any>, once: boolean) {
    let listeners = this.#listeners.get(event);
    if (!listeners) this.#listeners.set(event, (listeners = new Map()));
    listeners.set(listener, once);
  }
}
