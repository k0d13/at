import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { Cookie } from './cookie.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Cookie],
});
