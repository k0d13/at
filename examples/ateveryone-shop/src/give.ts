import { Command, IntegerOption, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { items } from './items.ts';
import { changeBags } from './store.ts';

export class Give extends Command {
  name = 'give';
  description = 'Give someone a treat, or some coins';
  override contexts = [InteractionContextType.Guild];
  override options = {
    who: new UserOption({ description: 'Who to give it to', required: true }),
    what: new StringOption({
      description: 'What to give them',
      required: true,
      choices: [
        { name: '🪙 Coins', value: 'coins' },
        ...items.map(({ name, emoji }) => ({ name: `${emoji} ${name}`, value: name })),
      ],
    }),
    amount: new IntegerOption({ description: 'How many, or 1', minValue: 1, maxValue: 1000 }),
  };

  async run(
    interaction: Command.Interaction<Give>,
    { who, what, amount = 1 }: Command.Options<Give>,
  ) {
    if (who.bot || who.id === interaction.user.id) {
      await interaction.reply({ content: 'Pick someone else', flags: MessageFlags.Ephemeral });
      return;
    }

    const given = await changeBags(
      { userId: interaction.user.id, item: what, by: -amount },
      { userId: who.id, item: what, by: amount },
    );
    if (!given) {
      await interaction.reply({
        content: 'You do not have that many',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const emoji = items.find(({ name }) => name === what)?.emoji ?? '🪙';
    await interaction.reply(`${interaction.user} gave ${who} ${emoji} ${amount} × ${what}`);
  }
}
