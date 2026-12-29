import { Command } from 'ateveryone';
import { Authorization } from 'atsomeone';
import { Baker } from './baker.ts';
import { getBaked, getTokens, setBaked, setTokens } from './store.ts';

export class Bake extends Command {
  name = 'bake';
  description = 'Bake a cookie';

  async run(interaction: Command.Interaction<Bake>) {
    const { client, user } = interaction;

    const { count, firstBaked = Date.now() } = await getBaked(user.id);
    const baked = { count: count + 1, firstBaked };
    await setBaked(user.id, baked);
    await interaction.reply(`${user} has baked ${baked.count} 🍪`);

    const tokens = await getTokens(user.id);
    if (!tokens) return;

    const authorization = new Authorization(client, tokens);
    if (authorization.expired) await setTokens(user.id, await authorization.refresh());
    await Baker.set(authorization, Baker.values(baked), user.username);
  }
}
