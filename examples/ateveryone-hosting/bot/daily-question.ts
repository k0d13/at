import { Task } from '@ateveryone/schedule';
import { TextChannel } from 'atsomeone';

/** Again and again, on a schedule. */
export class DailyQuestion extends Task {
  id = 'daily-question';
  override schedule = '0 9 * * *';

  async run() {
    const channel = await this.client.channels.fetch(process.env.CHANNEL_ID!);
    if (channel instanceof TextChannel) await channel.send('What are you reading?');
  }
}
