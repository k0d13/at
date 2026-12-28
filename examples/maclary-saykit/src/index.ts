import { Interactions } from '@bitzer/http/interactions';
import { time } from '@discordjs/formatters';
import { Cooldowns, MemoryStore } from '@maclary/cooldowns';
import { SayKit } from '@maclary/saykit';
import { Client } from 'bitzer';
import { MessageFlags } from 'discord-api-types/v10';
import { App } from 'maclary';
import { Hug } from './hug.ts';
import { catalogue, say, scope } from './i18n.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
  extensions: [
    new SayKit({ catalogue, scope }),
    new Cooldowns({
      // Enough to try it here. Once deployed, a worker needs a store outside its own memory
      store: new MemoryStore(),
      reply: (_, end) => ({
        content: say`You can hug again ${time(end, 'R')}`,
        flags: MessageFlags.Ephemeral,
      }),
    }),
  ],
  // The only precondition here is GuildOnly
  async denied(interaction) {
    await interaction.reply({
      content: say`You can only hug people in a server`,
      flags: MessageFlags.Ephemeral,
    });
  },
});
