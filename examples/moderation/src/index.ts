import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
import { Ban } from './commands/ban.ts';
import { Kick } from './commands/kick.ts';
import { Purge } from './commands/purge.ts';
import { Slowmode } from './commands/slowmode.ts';
import { TimeOut } from './commands/time-out.ts';
import { Unban } from './commands/unban.ts';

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
