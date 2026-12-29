import type { Plugin } from 'atsomeone';
import { Cron } from 'croner';
import type { Task } from '../tasks/task.js';

/** Runs tasks when they are due, by keeping time itself or when a host says so. */
export class Scheduler {
  readonly #types: readonly Task.Type[];
  #started = false;

  constructor(types: readonly Task.Type[]) {
    this.#types = types;
  }

  get isEmpty() {
    return !this.#types.length;
  }

  tasks(client: unknown) {
    return this.#types.map((type) => new type(client));
  }

  // A Durable Object starts the app again and again, to stay awake
  start(client: unknown) {
    if (this.#started) return;
    this.#started = true;

    const options = { mode: '5-part', timezone: 'UTC' } as const;
    for (const task of this.tasks(client))
      new Cron(task.schedule, options, async () => {
        try {
          await task.run();
        } catch (error) {
          console.error(error);
        }
      });
  }

  run(client: unknown, schedule: string, context: Plugin.RequestContext) {
    const tasks = this.tasks(client).filter((task) => task.schedule === schedule);
    if (!tasks.length) throw new Error(`No task has the schedule "${schedule}"`);

    // Each on its own, so that one failing does not stop the others
    for (const task of tasks) context.waitUntil((async () => task.run())());
  }
}
