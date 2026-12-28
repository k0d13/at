import { Interactions } from '@bitzer/http/interactions';
import { Client } from 'bitzer';
import { MessageFlags } from 'discord-api-types/v10';
import { App, BotPermissions, GuildOnly, UserPermissions } from 'maclary';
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
  async denied(interaction, by) {
    let content = 'You cannot use this';
    if (by instanceof GuildOnly) content = 'This only works in a server';
    if (by instanceof UserPermissions) content = `You need ${by.missing} to use this`;
    if (by instanceof BotPermissions) content = `I need ${by.missing} to do this`;

    await interaction.reply({ content, flags: MessageFlags.Ephemeral });
  },
});
