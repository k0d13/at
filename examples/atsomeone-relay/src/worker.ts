import { RelayedEvents } from '@atsomeone/gateway/relay';
import { Client, type Plugin } from 'atsomeone';
import { ChannelType } from 'discord-api-types/v10';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    const client = new Client({
      env: { token: process.env.DISCORD_TOKEN, relaySecret: process.env.RELAY_SECRET },
      plugins: [new RelayedEvents()],
    });

    client.on(RelayedEvents.Events.ChannelCreate, async (channel) => {
      if (channel.type === ChannelType.GuildText) await channel.send('First!');
    });

    return client.plugin(RelayedEvents).handle(request, ctx);
  },
};
