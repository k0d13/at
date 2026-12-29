import { Interactions } from '@bitzer/http/interactions';
import { SayKit } from '@maclary/saykit';
import { Client } from 'bitzer';
import { App } from 'maclary';
import { Hug } from './hug.ts';
import { catalogue, scope } from './i18n.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
  extensions: [new SayKit({ catalogue, scope })],
});
