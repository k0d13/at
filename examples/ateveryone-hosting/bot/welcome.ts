import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';

/** An event that only comes over the gateway, or from a relay beside one. */
export class Welcome extends Event<Gateway> {
  readonly name = Gateway.Events.GuildMemberAdd;

  async run(...[member]: Event.Args<Welcome>) {
    await member.user.send('Welcome!');
  }
}
