export namespace EventEmitter {
  export type Events = Record<string, unknown[]>;
  export type Listener<Args extends unknown[]> = (...args: Args) => unknown;
}

export class EventEmitter<E extends EventEmitter.Events> {
  // Each listener against whether it is removed after its first call
  readonly #listeners = new Map<string, Map<EventEmitter.Listener<any>, boolean>>();

  on<K extends keyof E & string>(event: K, listener: EventEmitter.Listener<E[K]>) {
    this.#add(event, listener, false);
  }
  once<K extends keyof E & string>(event: K, listener: EventEmitter.Listener<E[K]>) {
    this.#add(event, listener, true);
  }
  off<K extends keyof E & string>(event: K, listener: EventEmitter.Listener<E[K]>) {
    this.#listeners.get(event)?.delete(listener);
  }

  listenerCount(event: keyof E & string) {
    return this.#listeners.get(event)?.size ?? 0;
  }

  async emit<K extends keyof E & string>(event: K, ...args: E[K]): Promise<void> {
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
