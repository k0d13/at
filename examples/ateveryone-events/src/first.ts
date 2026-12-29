import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';
import { ChannelType } from 'discord-api-types/v10';

export class First extends Event<Gateway> {
  readonly name = Gateway.Events.ChannelCreate;

  async run(...[channel]: Event.Args<First>) {
    if (channel.type === ChannelType.GuildText) await channel.send('First!');
  }
}
