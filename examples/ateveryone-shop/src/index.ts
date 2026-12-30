import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
import { Bag } from './bag.ts';
import { Daily } from './daily.ts';
import { Give } from './give.ts';
import { Shop } from './shop.ts';

export const app = new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Shop, Daily, Bag, Give],
});

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
};
