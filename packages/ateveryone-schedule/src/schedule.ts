import { Plugin } from 'ateveryone';
import { Cron } from 'croner';
import { MemoryStore } from './memory-store.js';
import type { Task } from './task.js';

declare module 'ateveryone' {
  namespace Plugin {
    interface Causes {
      /** This task was due. Added by the `Schedule` plugin */
      task: Task;
    }
  }
}

export namespace Schedule {
  /** Something a store keeps, as `take` gives it. */
  export interface Entry {
    key: string;
    value: unknown;
  }

  /**
   * Somewhere that outlasts the process, to keep when tasks are due.
   *
   * It can keep other things too, so one can be shared with `Gateway`. Those have no `due`, so
   * `take` and `next` leave them out. Every value is safe to turn into JSON.
   */
  export interface Store {
    /** Give the value of this key, or `undefined` if there is none */
    get(key: string): unknown;
    /**
     * Keep a value, in place of any with the same key.
     *
     * When given `from`, only if there is one that is due then. It has to check that and write at
     * once, or a time that was just moved or cancelled could come back.
     */
    put(key: string, value: unknown, due?: number, from?: number): unknown;
    /** Forget a value, but only if it is due then when given a time */
    delete(key: string, due?: number): unknown;
    /**
     * Give those due by `now`, and make them due at `until` instead.
     *
     * It has to do both at once, so that nobody else is given the same ones. They are deleted or
     * moved once dealt with, so any still there at `until` were cut off.
     */
    take(now: number, until: number): readonly Entry[] | Promise<readonly Entry[]>;
    /** When the first is due, in milliseconds since 1970, or `undefined` if there are none */
    next(): number | undefined | Promise<number | undefined>;
  }

  // What is kept for a time from `at`
  export interface Kept {
    state: Record<string, unknown>;
    /** How many times it has thrown */
    failures: number;
  }

  /** What `Schedule` runs. */
  export interface Options {
    /** Every task, for both those with a `schedule` and those given a time */
    tasks: readonly Task.Type[];
    /**
     * Where to keep when they are due, or how to reach it if that differs by request.
     *
     * Hosts that call `app.tick` need one. With `app.connect` it is kept in memory without one, so
     * a restart forgets the times tasks were given.
     */
    store?: Store | (() => Store);
  }
}

/**
 * Runs tasks when they are due, on a schedule or at a time they are given.
 *
 * `app.connect` keeps time by itself. On a host that does not stay on, call `app.tick` every minute.
 *
 * @example
 * ```ts
 * const app = new App({
 *   client,
 *   commands: [RemindMe],
 *   plugins: [new Schedule({ tasks: [DailyQuestion, Remind], store })],
 * });
 * ```
 */
export class Schedule extends Plugin {
  // By task class, for one to be given a time from anywhere
  static readonly #all = new WeakMap<Function, Schedule>();
  // How long a run can take before it is seen as cut off, and tried again
  static readonly #patience = 5 * 60_000;
  // How long to wait before each new try of one that threw, after which it is given up on
  static readonly #waits = [1, 5, 30, 120].map((minutes) => minutes * 60_000);
  // Other processes can add to the store too, so look now and then
  static readonly #longestSleep = 60_000;

  // By id. These are only to know about each, as they have no client to run with
  readonly #tasks = new Map<string, { type: Task.Type; task: Task }>();
  readonly #findStore: () => Schedule.Store | undefined;
  readonly #memory = new MemoryStore();
  #isBooked = false;
  // What to run tasks with, while this keeps time itself
  #context: Plugin.Context | undefined;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #wakesAt: number | undefined;

  override readonly actions;

  /** @throws If two tasks have the same id, or one is not made right */
  constructor({ tasks, store }: Schedule.Options) {
    super();
    this.#findStore = typeof store === 'function' ? store : () => store;
    for (const type of tasks) {
      this.#add(type);
      Schedule.#all.set(type, this);
    }
    this.actions = [...this.#tasks.values()].flatMap(({ task }) => task.actions);
  }

  // The last one made, as a host can make a bot again in the same process, such as a Durable Object
  static '~of'(type: Function) {
    const schedule = this.#all.get(type);
    if (!schedule) throw new Error(`Add ${type.name} to the tasks of a Schedule`);
    return schedule;
  }

  override async connect(context: Plugin.Context) {
    if (this.#context) return;

    this.#context = context;
    await this.#wake();
  }

  override async destroy() {
    this.#context = undefined;
    this.#wakesAt = undefined;
    clearTimeout(this.#timer);
  }

  override async tick(context: Plugin.TickContext) {
    const runs = await this.#startDue(context);
    for (const run of runs) context.waitUntil(run);
    await Promise.allSettled(runs);
  }

  async '~put'(type: Function, when: Date, state: Record<string, unknown>, id?: string) {
    const task = this.#find(type);
    const due = when.getTime();
    if (Number.isNaN(due)) throw new RangeError(`Task ${task.id} was given an invalid date`);

    const key = this.#keyOf(task, id ?? crypto.randomUUID());
    const kept: Schedule.Kept = { state: this.#read(task, state), failures: 0 };
    await this.#store.put(key, kept, due);
    this.#wakeBy(due);
  }

  async '~cancel'(type: Function, id: string) {
    await this.#store.delete(this.#keyOf(this.#find(type), id));
  }

  get #store() {
    const store = this.#findStore();
    if (store) return store;
    // Nothing would be left of it by the next time a host runs this
    if (!this.#context)
      throw new Error('Give the Schedule a store, or connect the app before using its tasks');
    return this.#memory;
  }

  #add(type: Task.Type) {
    const task = new type();
    const { id, schedule, state } = task;
    if (id.includes(':')) throw new Error(`Task ${id} cannot have a : in its id`);
    if (this.#tasks.has(id)) throw new Error(`There are two tasks with the id ${id}`);
    if (schedule && Object.keys(state).length)
      throw new Error(`Task ${id} has a schedule, so nothing would give it state`);
    // Throws if it cannot be read, which is better now than when it is due
    if (schedule) this.#nextOf(schedule);
    this.#tasks.set(id, { type, task });
  }

  #find(type: Function) {
    return [...this.#tasks.values()].find((entry) => entry.type === type)!.task;
  }

  // Shared with whatever else is in the store. Only the time for a schedule has no name
  #keyOf(task: Task, name?: string) {
    return ['task', task.id, ...(name === undefined ? [] : [name])].join(':');
  }

  // Only what the task asks for, as it could have been kept before that changed
  #read({ id, state: types }: Task, state: Record<string, unknown>) {
    return Object.fromEntries(
      Object.entries(types).map(([key, type]) => {
        if (state[key] === undefined) throw new Error(`Task ${id} was not given its ${key}`);
        return [key, type(state[key])];
      }),
    );
  }

  #nextOf(schedule: string) {
    return new Cron(schedule, { mode: '5-part', timezone: 'UTC' }).nextRun()?.getTime();
  }

  async #book(store: Schedule.Store, task: Task, schedule: string) {
    const due = this.#nextOf(schedule);
    if (due !== undefined) await store.put(this.#keyOf(task), { schedule }, due);
  }

  // Leaves any that are there, as one whose time passed while nothing ran is still to be done
  async #bookAll(store: Schedule.Store) {
    if (this.#isBooked) return;

    for (const { task } of this.#tasks.values()) {
      if (!task.schedule) continue;
      const booked = (await store.get(this.#keyOf(task))) as { schedule?: string } | undefined;
      if (booked?.schedule !== task.schedule) await this.#book(store, task, task.schedule);
    }
    this.#isBooked = true;
  }

  // Gives them while they are still running
  async #startDue(context: Plugin.Context) {
    const store = this.#store;
    await this.#bookAll(store);

    const now = Date.now();
    const until = now + Schedule.#patience;
    const entries = await store.take(now, until);
    return entries.map((entry) => this.#run(context, store, entry, until));
  }

  async #run(
    context: Plugin.Context,
    store: Schedule.Store,
    { key, value }: Schedule.Entry,
    until: number,
  ) {
    const [, id, name] = key.split(':');
    const { type, task } = this.#tasks.get(id!) ?? {};

    if (name === undefined) {
      // Neither is there if it was taken out of the code since
      if (!type || !task?.schedule) return void (await store.delete(key, until));

      // Before it runs, as that can take longer than until the next time
      await this.#book(store, task, task.schedule);
      await this.#runTask(context, type, () => ({}));
      return;
    }

    const { state, failures } = value as Schedule.Kept;
    let wait: number | undefined;
    try {
      if (!type || !task) throw new Error(`There is no task for ${key}`);
      await this.#runTask(context, type, () => {
        const read = this.#read(task, state);
        // Trying again could only help from here on
        wait = Schedule.#waits[failures];
        return read;
      });
      wait = undefined;
    } finally {
      // Neither does anything if it was given another time or cancelled while it ran
      if (wait === undefined) {
        await store.delete(key, until);
      } else {
        const due = Date.now() + wait;
        const kept: Schedule.Kept = { state, failures: failures + 1 };
        await store.put(key, kept, due, until);
        this.#wakeBy(due);
      }
    }
  }

  // The state is read inside, so that plugins see it if that throws
  async #runTask(
    { client, run }: Plugin.Context,
    type: Task.Type,
    read: () => Record<string, unknown>,
  ) {
    const task = new type(client);
    await run({ task }, async () => {
      await task.run(read());
    });
  }

  // The soonest that anything asks for wins
  #wakeBy(time: number) {
    // Without a context, a host keeps time instead
    if (!this.#context || (this.#wakesAt !== undefined && this.#wakesAt <= time)) return;

    this.#wakesAt = time;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.#wake(), Math.max(time - Date.now(), 0));
  }

  async #wake() {
    const context = this.#context;
    if (!context) return;

    this.#wakesAt = undefined;
    this.#wakeBy(Date.now() + Schedule.#longestSleep);
    try {
      // Not waited for, as others can be due before these are done
      for (const run of await this.#startDue(context)) run.catch(console.error);
      this.#wakeBy((await this.#store.next()) ?? Infinity);
    } catch (error) {
      // Nobody is there to catch it, and it tries again soon
      console.error(error);
    }
  }
}
