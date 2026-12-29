export namespace EventEmitter {
  export type Events = Record<string, unknown[]>;
  export type Listener<Args extends unknown[]> = (...args: Args) => unknown;
}

export class EventEmitter<Events extends EventEmitter.Events> {
  // Each listener against whether it is removed after its first call
  readonly #listeners = new Map<string, Map<EventEmitter.Listener<any>, boolean>>();

  on<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, false);
  }
  once<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#add(event, listener, true);
  }
  off<Name extends keyof Events & string>(
    event: Name,
    listener: EventEmitter.Listener<Events[Name]>,
  ) {
    this.#listeners.get(event)?.delete(listener);
  }

  listenerCount(event: keyof Events & string) {
    return this.#listeners.get(event)?.size ?? 0;
  }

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
