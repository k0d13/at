import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';
import { MessageFlags } from 'discord-api-types/v10';
import { App } from 'maclary';
import { Hug } from './hug.ts';
import { Random } from './random.ts';
import { Time } from './time.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug, Random, Time],
  // The only precondition here is GuildOnly
  async denied(interaction) {
    await interaction.reply({
      content: 'This only works in a server',
      flags: MessageFlags.Ephemeral,
    });
  },
});
