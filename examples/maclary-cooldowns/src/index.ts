import { Interactions } from '@bitzer/http/interactions';
import { Cooldowns, MemoryStore } from '@maclary/cooldowns';
import { Client } from 'bitzer';
import { App } from 'maclary';
import { Cookie } from './cookie.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Cookie],
  extensions: [
    new Cooldowns({
      // Enough to try it here. Once deployed, a worker needs a store outside its own memory
      store: new MemoryStore(),
      reply: (_, end) => `The next batch is ready <t:${Math.ceil(end.getTime() / 1000)}:R>`,
    }),
  ],
});
