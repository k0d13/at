import { Interactions } from '@atsomeone/http/interactions';
import { Client, type Plugin } from 'atsomeone';
import { onInteraction } from './suggest.ts';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    // Create a separate client for each Worker request
    const client = new Client({
      token: process.env.DISCORD_TOKEN,
      plugins: [new Interactions({ publicKey: process.env.DISCORD_PUBLIC_KEY })],
    });

    client.on(Interactions.Events.InteractionCreate, onInteraction);

    return client.handle(request, ctx);
  },
};
