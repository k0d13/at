import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';

/** Welcomes new members through a gateway event, received directly or via a relay. */
export class Welcome extends Event<Gateway> {
  readonly name = Gateway.Events.GuildMemberAdd;

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send('Welcome!');
  }
}
