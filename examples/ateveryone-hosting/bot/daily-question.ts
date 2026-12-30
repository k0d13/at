import { Task } from '@ateveryone/schedule';
import { TextChannel } from 'atsomeone';

/** Posts a question every day at 09:00 UTC. */
export class DailyQuestion extends Task {
  id = 'daily-question';
  override schedule = '0 9 * * *';

  async run() {
    const channel = await this.client.channels.fetch(process.env.CHANNEL_ID!);
    if (channel instanceof TextChannel) await channel.send('What are you reading?');
  }
}
