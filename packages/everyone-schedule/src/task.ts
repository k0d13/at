import type { BaseAction, StateField } from 'ateveryone';
import type { Client } from 'atsomeone';
import { MissingTaskClientError } from '#/errors/missing-task-client-error.js';
import { Schedule } from './schedule.js';

export namespace Task {
  /** Task class accepted by `Schedule.Options.tasks`. */
  export type Type = new (client?: any) => Task;

  /** State passed to `run`, inferred from the task's `state` declaration. */
  export type State<Self extends Pick<Task, 'state'>> = BaseAction.State<Self>;

  /** Options for scheduling a single run with `Task.at`. */
  export interface AtOptions {
    /** Identifies a pending run within this task. Reuse the ID to reschedule or cancel it. */
    id?: string;
  }
}

/**
 * A recurring or one-time job. The scheduler creates a new instance for each run.
 *
 * @example
 * ```ts
 * class DailyQuestion extends Task {
 *   id = 'daily-question';
 *   override schedule = '0 9 * * *';
 *
 *   async run() {
 *     const channel = await this.client.channels.fetch(channelId);
 *     if (channel instanceof TextChannel) await channel.send('What are you reading?');
 *   }
 * }
 *
 * class Remind extends Task {
 *   id = 'remind';
 *   override state = { user: String, text: String };
 *
 *   async run({ user, text }: Task.State<Remind>) {
 *     await (await this.client.users.fetch(user)).send(text);
 *   }
 * }
 *
 * await Remind.at(tomorrow, { user: interaction.user.id, text: 'Water me' });
 * ```
 */
export abstract class Task {
  readonly #client: Client | undefined;

  /** Unique task ID within the scheduler. Colons are reserved. */
  abstract readonly id: string;

  /** Five-field cron expression for recurring runs, evaluated in UTC. */
  readonly schedule: string | undefined;

  /**
   * Fields passed to `at`, such as `{ user: String }`. Each is `String`, `Number`, `Boolean` or a
   * list of allowed values, declared `as const` for its exact types. End a name with `?`,
   * such as `'note?'`, to make the field optional, as for one added while runs are pending. Recurring
   * tasks cannot declare state because cron supplies no arguments.
   */
  readonly state: Record<string, StateField.Type> = {};

  /** Action classes for the buttons, menus and views this handler sends. */
  readonly actions: readonly BaseAction.Type[] = [];

  constructor(client?: Client) {
    this.#client = client;
  }

  /**
   * Discord client for the current run.
   *
   * @throws If the task has no client, as can happen during field initialisation.
   */
  get client(): Client {
    if (!this.#client) throw new MissingTaskClientError({ taskId: this.id });
    return this.#client;
  }

  /**
   * Schedules a single run at `when`. Past dates run at the next opportunity.
   *
   * A persistent store preserves the run across restarts. If `run` throws, the scheduler retries up
   * to four times over about two and a half hours. If several schedulers register this task, the
   * most recently created one handles the call.
   *
   * @throws If no scheduler registered this task, storage is unavailable, or the date or state is
   *   invalid.
   */
  // Pick avoids a circular type when a task schedules itself
  static async at<Self extends Pick<Task, 'state'>>(
    this: new (client?: any) => Self,
    when: Date,
    ...[state, options]: BaseAction.With<Self, Task.AtOptions>
  ) {
    await Schedule['~of'](this)['~put'](this, when, state ?? {}, options?.id);
  }

  /**
   * Cancels a pending run by ID. Has no effect if the run already finished or the ID is unknown.
   *
   * @throws If no scheduler registered this task or storage is unavailable.
   */
  static async cancel(this: new (client?: any) => Pick<Task, 'state'>, id: string) {
    await Schedule['~of'](this)['~cancel'](this, id);
  }

  /** Executes one run with the state supplied when it was scheduled. */
  abstract run(state: Record<string, unknown>): unknown;
}
