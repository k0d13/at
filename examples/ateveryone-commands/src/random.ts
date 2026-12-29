import { Command, CommandGroup, IntegerOption } from 'ateveryone';

export class Random extends CommandGroup {
  name = 'random';
  description = 'Leave it to chance';
  commands = [Coin, Dice];
}

export class Coin extends Command {
  name = 'coin';
  description = 'Flip a coin';

  async run(interaction: Command.Interaction<Coin>) {
    await interaction.reply(Math.random() < 0.5 ? 'Heads' : 'Tails');
  }
}

export class Dice extends Command {
  name = 'dice';
  description = 'Roll a dice';
  override options = {
    sides: new IntegerOption({ description: 'How many sides, or 6', minValue: 2, maxValue: 100 }),
  };

  async run(interaction: Command.Interaction<Dice>, { sides = 6 }: Command.Options<Dice>) {
    await interaction.reply(`You rolled ${Math.ceil(Math.random() * sides)}`);
  }
}
