import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';

export class Ready extends Event<Gateway> {
  readonly name = Gateway.Events.Ready;

  run(...[user]: Event.Args<Ready>) {
    console.log(`Ready as ${user.username}, try making a channel`);
  }
}
