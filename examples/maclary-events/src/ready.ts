import { Gateway } from '@bitzer/gateway';
import { Event } from 'maclary';

export class Ready extends Event<Gateway> {
  readonly name = Gateway.Events.Ready;

  run(...[user]: Event.Args<Ready>) {
    console.log(`Ready as ${user.username}, try making a channel`);
  }
}
