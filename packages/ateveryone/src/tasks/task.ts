import type { Client } from 'atsomeone';
import type { BaseAction } from '#/actions/base-action.js';

export namespace Task {
  /** What `tasks` takes: a task class. */
  export type Type = new (client: any) => Task;
}

/**
 * Runs code on a schedule.
 *
 * Like events, one is made for each client.
 *
 * @example
 * ```ts
 * class DailyQuestion extends Task {
 *   schedule = '0 9 * * *';
 *
 *   async run() {
 *     const channel = await this.client.channels.fetch(channelId);
 *     if (channel instanceof TextChannel) await channel.send('What are you reading?');
 *   }
 * }
 * ```
 */
export abstract class Task {
  /** A client to do things with, as nobody used anything to start this. */
  readonly client: Client;

  /**
   * When to run, as a cron expression in UTC.
   *
   * Write weekdays as names, such as `MON`, as hosts do not agree on which number is which.
   */
  abstract readonly schedule: string;

  /** The buttons, menus and views this sends, so that they are answered. */
  readonly actions: readonly BaseAction.Type[] = [];

  constructor(client: Client) {
    this.client = client;
  }

  /** Do what the task is for. */
  abstract run(): unknown;
}
