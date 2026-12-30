import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
import { Ban } from './ban.ts';
import { Kick } from './kick.ts';
import { Purge } from './purge.ts';
import { Slowmode } from './slowmode.ts';
import { TimeOut } from './time-out.ts';
import { Unban } from './unban.ts';

export const app = new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Ban, Unban, Kick, TimeOut, Purge, Slowmode],
});

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
};
