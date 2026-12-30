import type { BaseAction } from 'ateveryone';
import type { Client } from 'atsomeone';
import { Schedule } from './schedule.js';

export namespace Task {
  /** What `tasks` takes: a task class. */
  export type Type = new (client?: any) => Task;

  /** The state `run` is given, for a task to say with its own class. */
  export type State<Self extends Pick<Task, 'state'>> = BaseAction.State<Self>;

  /** How to set a time for a task. */
  export interface AtOptions {
    /** Name it, such as after who it is for, to move or cancel it later */
    id?: string;
  }
}

/**
 * Runs code at a time: again and again with a `schedule`, or whenever `at` says.
 *
 * One is made for each run.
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

  /** Says which task a time was for. It has to differ between tasks, and cannot have a `:` in it. */
  abstract readonly id: string;

  /** When to run by itself, as a cron expression in UTC. */
  readonly schedule: string | undefined;

  /**
   * What `at` has to give it to run with, such as `{ user: String }`.
   *
   * A task with a schedule cannot have any, as nothing would give it.
   */
  readonly state: Record<string, typeof String | typeof Number> = {};

  /** The buttons, menus and views this sends, so that they are answered. */
  readonly actions: readonly BaseAction.Type[] = [];

  constructor(client?: Client) {
    this.#client = client;
  }

  /**
   * A client to do things with, as nobody used anything to start this.
   *
   * @throws If used outside of `run`, such as in a field, as there may be none yet
   */
  get client(): Client {
    if (!this.#client) throw new Error(`Task ${this.id} only has a client in its run method`);
    return this.#client;
  }

  /**
   * Run the task once at this time, or as soon as it can if that has passed.
   *
   * It is kept in the `store` of the schedule, so it still runs if the bot restarts before then. If
   * `run` throws, it is tried again up to four times, over about two and a half hours.
   * If several schedules have the task, it is for the one made last.
   *
   * @throws If no schedule has the task, or it has nowhere to keep this
   */
  // Not that it extends Task, or a task that sets its next time would need its own type to work it out
  static async at<Self extends Pick<Task, 'state'>>(
    this: new (client?: any) => Self,
    when: Date,
    ...[state, options]: BaseAction.With<Self, Task.AtOptions>
  ) {
    await Schedule['~of'](this)['~put'](this, when, state ?? {}, options?.id);
  }

  /**
   * Cancel a time by the `id` it was given. Does nothing if there is none, such as if it has run.
   *
   * @throws If no schedule has the task, or it has nowhere to keep times
   */
  static async cancel(this: new (client?: any) => Pick<Task, 'state'>, id: string) {
    await Schedule['~of'](this)['~cancel'](this, id);
  }

  /** Do what the task is for, with the state it was given. */
  abstract run(state: Record<string, unknown>): unknown;
}
