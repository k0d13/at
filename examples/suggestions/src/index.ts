import { Interactions } from '@atsomeone/http/interactions';
import { Client, type Plugin } from 'atsomeone';
import { onInteraction } from './suggest.ts';

export default {
  fetch(request: Request, _env: unknown, ctx: Plugin.RequestContext) {
    // Create a separate client for each Worker request
    const client = new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    });

    client.on(Interactions.Events.InteractionCreate, onInteraction);

    return client.handle(request, ctx);
  },
};
