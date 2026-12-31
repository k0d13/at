import { Command, IntegerOption, StringOption, UserOption } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';
import { items } from '../items.ts';
import { changeBags } from '../store.ts';

export class Give extends Command {
  name = 'give';
  description = 'Give another user coins or a bakery item';
  override contexts = [InteractionContextType.Guild];
  override options = {
    who: new UserOption({ description: 'Recipient of the gift', required: true }),
    what: new StringOption({
      description: 'Coins or bakery item to give',
      required: true,
      choices: [
        { name: '🪙 Coins', value: 'coins' },
        ...items.map(({ name, emoji }) => ({ name: `${emoji} ${name}`, value: name })),
      ],
    }),
    amount: new IntegerOption({
      description: 'Quantity to give (default 1)',
      minValue: 1,
      maxValue: 1000,
    }),
  };

  async run(
    interaction: Command.Interaction<Give>,
    { who, what, amount = 1 }: Command.Options<Give>,
  ) {
    if (who.bot || who.id === interaction.user.id) {
      await interaction.reply({
        content: 'Choose someone other than yourself.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const given = await changeBags(
      { userId: interaction.user.id, item: what, by: -amount },
      { userId: who.id, item: what, by: amount },
    );
    if (!given) {
      await interaction.reply({
        content:
          what === 'coins'
            ? "You don't have enough coins."
            : "You don't have enough of that item in your bag.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const emoji = items.find(({ name }) => name === what)?.emoji ?? '🪙';
    const gift =
      what === 'coins' ? `${amount} coin${amount === 1 ? '' : 's'}` : `${amount} × ${what}`;
    await interaction.reply(`${interaction.user} gave ${who} ${emoji} ${gift}.`);
  }
}
