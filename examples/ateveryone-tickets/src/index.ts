import { SayKit } from '@ateveryone/saykit';
import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { catalogue, scope } from './i18n.ts';
import { TicketPanel } from './ticket-panel.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [TicketPanel],
  extensions: [new SayKit({ catalogue, scope })],
});
