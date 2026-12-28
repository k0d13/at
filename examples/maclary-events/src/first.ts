import type { Gateway } from '@bitzer/gateway';
import { ChannelType } from 'discord-api-types/v10';
import { Event } from 'maclary';

export class First extends Event<Gateway> {
  readonly name = 'channelCreate';

  async run(...[channel]: Event.Args<First>) {
    if (channel.type === ChannelType.GuildText) await channel.send('First!');
  }
}
