import { Plugin, StateField } from 'ateveryone';
import { Client } from 'atsomeone';
import { Cron } from 'croner';
import { DuplicateTaskError } from '#/errors/duplicate-task-error.js';
import { InvalidTaskDateError } from '#/errors/invalid-task-date-error.js';
import { InvalidTaskIdError } from '#/errors/invalid-task-id-error.js';
import { InvalidTaskStateError } from '#/errors/invalid-task-state-error.js';
import { MissingTaskStateError } from '#/errors/missing-task-state-error.js';
import { MissingTaskStoreError } from '#/errors/missing-task-store-error.js';
import { RecurringTaskStateError } from '#/errors/recurring-task-state-error.js';
import { UnknownTaskError } from '#/errors/unknown-task-error.js';
import { MemoryStore } from './stores/memory-store.js';
import type { Task } from './task.js';

declare module 'ateveryone' {
  namespace Plugin {
    interface Causes {
      /** Task that triggered this run, supplied by the `Schedule` plugin. */
      task: Task;
    }
  }
}

export namespace Schedule {
  /** Key and value of an entry claimed by `take`. */
  export interface Entry {
    key: string;
    value: unknown;
  }

  /**
   * Storage for scheduled runs and their state.
   *
   * Values are JSON-serialisable. Entries without a due time can hold other data, such as gateway
   * sessions. Exclude those entries from `take` and `next`.
   */
  export interface Store {
    /** Returns the stored value or `undefined` if the key is absent. */
    get(key: string): unknown;
    /**
     * Inserts or replaces an entry. When `from` is supplied, update only an existing entry whose
     * due time matches `from`. Check and write atomically to avoid restoring a cancelled or
     * rescheduled run.
     */
    put(key: string, value: unknown, due?: number, from?: number): unknown;
    /** Deletes the entry. If `due` is supplied, the stored due time must match. */
    delete(key: string, due?: number): unknown;
    /**
     * Claims entries due by `now` and moves their due times to `until` in one atomic operation.
     * This prevents concurrent claims. Entries left unfinished become eligible again at `until`.
     */
    take(now: number, until: number): readonly Entry[] | Promise<readonly Entry[]>;
    /**
     * Earliest due time in milliseconds since the Unix epoch, or `undefined` if nothing is
     * scheduled.
     */
    next(): number | undefined | Promise<number | undefined>;
  }

  // State stored for a one-time run scheduled with Task.at
  export interface Kept {
    state: Record<string, unknown>;
    /** Number of failed attempts. */
    failures: number;
  }

  /** Configuration for recurring and one-time tasks. */
  export interface Options {
    /** Task classes registered with this scheduler. */
    tasks: readonly Task.Type[];
    /**
     * Store or factory that resolves a store for the current request.
     *
     * Required for `app.tick()`. With `app.connect()`, the default store is in memory and loses
     * pending runs on restart.
     */
    store?: Store | (() => Store);
  }
}

/**
 * Runs recurring tasks and one-time jobs when they become due.
 *
 * A long-running process starts the scheduler with `app.connect()`. Serverless hosts typically call
 * `app.tick()` once a minute.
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
  // Task.at and Task.cancel look up the scheduler by task class
  static readonly #all = new WeakMap<Function, Schedule>();
  // After this interval, another worker can reclaim a run whose process stopped
  static readonly #patience = 5 * 60_000;
  // Extend the claim this often during a run, leaving room for a few failed writes
  static readonly #renewal = 60_000;
  // Retry delays for failed runs. Once exhausted, the scheduler drops the run
  static readonly #waits = [1, 5, 30, 120].map((minutes) => minutes * 60_000);
  // Poll for runs added by other processes
  static readonly #longestSleep = 60_000;

  // These instances hold task metadata only. Each run gets a fresh instance with a client
  readonly #tasks = new Map<string, { type: Task.Type; task: Task }>();
  readonly #findStore: () => Schedule.Store | undefined;
  readonly #memory = new MemoryStore();
  #isBooked = false;
  // A connected app provides the execution context and lets the scheduler manage its own timer
  #context: Plugin.Context | undefined;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #wakesAt: number | undefined;

  override readonly actions;

  /** @throws If task IDs collide or a task definition is invalid. */
  constructor({ tasks, store }: Schedule.Options) {
    super();
    this.#findStore = typeof store === 'function' ? store : () => store;
    for (const type of tasks) {
      this.#add(type);
      Schedule.#all.set(type, this);
    }
    this.actions = [...this.#tasks.values()].flatMap(({ task }) => task.actions);
  }

  // Use the latest registration because hosts can recreate a bot in the same process
  static '~of'(type: Function) {
    const schedule = this.#all.get(type);
    if (!schedule) throw new UnknownTaskError({ task: type.name });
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
    if (Number.isNaN(due)) throw new InvalidTaskDateError({ taskId: task.id });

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
    // Without a connected app, an in-memory store would disappear between invocations
    if (!this.#context)
      throw new MissingTaskStoreError({
        tasks: [...this.#tasks.keys()],
      });
    return this.#memory;
  }

  #add(type: Task.Type) {
    const task = new type();
    const { id, schedule, state } = task;
    if (id.includes(':')) throw new InvalidTaskIdError({ taskId: id, class: type.name });
    const duplicate = this.#tasks.get(id);
    if (duplicate)
      throw new DuplicateTaskError({
        taskId: id,
        classes: [duplicate.type.name, type.name],
      });
    if (schedule && Object.keys(state).length)
      throw new RecurringTaskStateError({
        taskId: id,
        schedule,
        fields: Object.keys(state),
      });
    // Validate the cron expression at registration so invalid schedules fail early
    if (schedule) this.#nextOf(schedule);
    this.#tasks.set(id, { type, task });
  }

  #find(type: Function) {
    return [...this.#tasks.values()].find((entry) => entry.type === type)!.task;
  }

  // Namespace task keys in the shared store. Only recurring runs omit the name
  #keyOf(task: Task, name?: string) {
    return ['task', task.id, ...(name === undefined ? [] : [name])].join(':');
  }

  // Ignore fields stored before the task's state schema changed
  #read(task: Task, state: Record<string, unknown>) {
    return Object.fromEntries(
      StateField['~all'](task.state).map(({ name, type, isOptional }) => {
        const given = state[name];
        if (given === undefined && isOptional) return [name, undefined];
        if (given === undefined)
          throw new MissingTaskStateError({
            taskId: task.id,
            field: name,
            given: Object.keys(state),
          });
        const value = StateField['~read'](type, StateField['~write'](given));
        if (value === undefined)
          throw new InvalidTaskStateError({ taskId: task.id, field: name, value: given });
        return [name, value];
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

  // Preserve existing deadlines so overdue runs survive a restart
  async #bookAll(store: Schedule.Store) {
    if (this.#isBooked) return;

    for (const { task } of this.#tasks.values()) {
      if (!task.schedule) continue;
      const booked = (await store.get(this.#keyOf(task))) as { schedule?: string } | undefined;
      if (booked?.schedule !== task.schedule) await this.#book(store, task, task.schedule);
    }
    this.#isBooked = true;
  }

  // Return the pending promises so the caller decides whether to wait for completion
  async #startDue(context: Plugin.Context) {
    const store = this.#store;
    await this.#bookAll(store);

    const now = Date.now();
    const until = now + Schedule.#patience;
    const entries = await store.take(now, until);
    return entries.map((entry) =>
      this.#run(context, store, entry, until).catch((error) =>
        context.client.emit(Client.Events.Error, error),
      ),
    );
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
      // Discard stale entries if the task or its recurring schedule was removed
      if (!type || !task?.schedule) return void (await store.delete(key, until));

      // Book the next run first because this one may outlast the interval
      await this.#book(store, task, task.schedule);
      await this.#runTask(context, type, () => ({}));
      return;
    }

    const { state, failures } = value as Schedule.Kept;
    let wait: number | undefined;
    // Without this, a run longer than the claim would start again while still in progress
    let renewed = Promise.resolve();
    const renewing = setInterval(() => {
      renewed = renewed
        .then(async () => {
          const next = Date.now() + Schedule.#patience;
          await store.put(key, value, next, until);
          until = next;
        })
        .catch((error) => void context.client.emit(Client.Events.Error, error));
    }, Schedule.#renewal);
    try {
      if (!type || !task)
        throw new UnknownTaskError({
          task: id!,
          key,
          registered: [...this.#tasks.keys()],
        });
      await this.#runTask(context, type, () => {
        const read = this.#read(task, state);
        // Retry only after decoding succeeds. Retrying invalid state cannot fix it
        wait = Schedule.#waits[failures];
        return read;
      });
      wait = undefined;
    } finally {
      clearInterval(renewing);
      // A renewal in progress changes the deadline checked below
      await renewed;
      // The deadline check protects runs rescheduled or cancelled during execution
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

  // Decode state inside the plugin chain so plugins can handle decoding errors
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

  // Keep the earliest requested wake-up
  #wakeBy(time: number) {
    // Without a connected app, the host controls scheduling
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
      // Let other tasks start on time even if these runs are still pending
      await this.#startDue(context);
      this.#wakeBy((await this.#store.next()) ?? Infinity);
    } catch (error) {
      // The next poll retries
      await context.client.emit(Client.Events.Error, error);
    }
  }
}
