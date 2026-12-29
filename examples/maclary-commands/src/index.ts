import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';
import { App } from 'maclary';
import { AccountAge } from './account-age.ts';
import { Hug } from './hug.ts';
import { Random } from './random.ts';
import { Slowmode } from './slowmode.ts';
import { Time } from './time.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [AccountAge, Hug, Random, Slowmode, Time],
});
