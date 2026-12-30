import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';
import { Draw } from './draw.ts';

export class Ready extends Event<Gateway> {
  readonly name = Gateway.Events.Ready;

  run(...[user]: Event.Args<Ready>) {
    console.log(`Ready as ${user.username}, try /giveaway`);
    // Some can have ended while the bot was off
    new Draw(this.client).run();
  }
}
