// For action rows to take actions
import 'ateveryone/builders';
import {
  ActionRowBuilder,
  type ButtonBuilder,
  EmbedBuilder,
  type StringSelectMenuBuilder,
} from '@discordjs/builders';
import { Button, Command, StringSelect, View } from 'ateveryone';
import { ButtonStyle, MessageFlags } from 'discord-api-types/v10';
import { items } from './items.ts';
import { getBag, setBag } from './store.ts';

export class Shop extends Command {
  name = 'shop';
  description = 'Buy something from the bakery';
  override actions = [Counter];

  async run(interaction: Command.Interaction<Shop>) {
    await Counter.reply(interaction, { shelf: 'Breads', picked: 'Baguette' });
  }
}

export class Counter extends View {
  id = 'counter';
  override state = { shelf: String, picked: String };
  override actions = [PickItem, Buy, Sell];

  async render(interaction: View.Interaction<Counter>, { shelf, picked }: View.State<Counter>) {
    const bag = await getBag(interaction.user.id);
    const onShelf = items.filter((item) => item.shelf === shelf);
    const item = items.find(({ name }) => name === picked)!;
    const owned = bag.items[picked] ?? 0;

    return {
      // Only they can see it, so nobody else can press anything
      flags: MessageFlags.Ephemeral,
      embeds: [
        new EmbedBuilder()
          .setTitle(shelf)
          .setDescription(
            onShelf.map(({ emoji, name, price }) => `${emoji} ${name}, ${price} coins`).join('\n'),
          )
          .setFooter({ text: `You have ${bag.coins} coins and ${owned} × ${picked}` }),
      ],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          Counter.with(
            { shelf: 'Breads', picked: 'Baguette' },
            { label: 'Breads', disabled: shelf === 'Breads' },
          ),
          Counter.with(
            { shelf: 'Cakes', picked: 'Cupcake' },
            { label: 'Cakes', disabled: shelf === 'Cakes' },
          ),
        ),
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          PickItem.with(
            { shelf },
            {
              choices: onShelf.map(({ name, emoji }) => ({
                label: name,
                value: name,
                emoji: { name: emoji },
                default: name === picked,
              })),
            },
          ),
        ),
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          Buy.with(
            { shelf, picked },
            { label: `Buy for ${item.price}`, disabled: bag.coins < item.price },
          ),
          Sell.with({ shelf, picked }, { disabled: owned === 0 }),
        ),
      ],
    };
  }
}

export class PickItem extends StringSelect {
  id = 'pick-item';
  override state = { shelf: String };
  choices = items.map(({ name }) => name);

  async run(
    interaction: StringSelect.Interaction<PickItem>,
    [picked]: string[],
    { shelf }: StringSelect.State<PickItem>,
  ) {
    await Counter.update(interaction, { shelf, picked: picked! });
  }
}

export class Buy extends Button {
  id = 'buy';
  label = 'Buy';
  override style = ButtonStyle.Success;
  override state = { shelf: String, picked: String };

  async run(interaction: Button.Interaction<Buy>, { shelf, picked }: Button.State<Buy>) {
    const { price } = items.find(({ name }) => name === picked)!;
    const { coins, items: owned } = await getBag(interaction.user.id);

    // The button can be from before they spent their coins somewhere else
    if (coins >= price)
      await setBag(interaction.user.id, {
        coins: coins - price,
        items: { ...owned, [picked]: (owned[picked] ?? 0) + 1 },
      });

    await Counter.update(interaction, { shelf, picked });
  }
}

export class Sell extends Button {
  id = 'sell';
  label = 'Sell one back';
  override style = ButtonStyle.Danger;
  override state = { shelf: String, picked: String };

  async run(interaction: Button.Interaction<Sell>, { shelf, picked }: Button.State<Sell>) {
    const { price } = items.find(({ name }) => name === picked)!;
    const { coins, items: owned } = await getBag(interaction.user.id);
    const count = owned[picked] ?? 0;

    if (count > 0)
      await setBag(interaction.user.id, {
        coins: coins + price,
        items: { ...owned, [picked]: count - 1 },
      });

    await Counter.update(interaction, { shelf, picked });
  }
}
