// Let Discord.js action rows accept framework actions
import 'ateveryone/builders';
import {
  type ButtonBuilder,
  ContainerBuilder,
  type StringSelectMenuBuilder,
} from '@discordjs/builders';
import { Button, Command, StringSelect, View } from 'ateveryone';
import { ButtonStyle, MessageFlags } from 'discord-api-types/v10';
import { items } from '../items.ts';
import { changeBags, getBag } from '../store.ts';

export class Shop extends Command {
  name = 'shop';
  description = 'Buy and sell bread and cakes at the bakery';
  override actions = [Counter];

  async run(interaction: Command.Interaction<Shop>) {
    await Counter.send(interaction, { picked: 'Baguette' });
  }
}

export class Counter extends View {
  id = 'counter';
  override state = { picked: String };
  override actions = [PickItem, Buy, Sell];

  async render({ picked }: View.State<Counter>, interaction: View.Interaction<Counter>) {
    const bag = await getBag(interaction.user.id);
    const { shelf, price, sellPrice } = items.find(({ name }) => name === picked)!;
    const onShelf = items.filter((item) => item.shelf === shelf);

    return {
      // Only the shopper can see and use this ephemeral message
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
      components: [
        new ContainerBuilder()
          .addTextDisplayComponents((text) =>
            text.setContent(
              [
                `### ${shelf}`,
                ...onShelf.map(({ emoji, name, price }) => {
                  const owned = bag.items[name];
                  return `${emoji} ${name} · ${price} coins${owned ? ` (you have ${owned})` : ''}`;
                }),
                `-# Balance · 🪙 ${bag.coins}`,
              ].join('\n'),
            ),
          )
          .addActionRowComponents<ButtonBuilder>((row) =>
            row.addComponents(
              Counter.with(
                { picked: 'Baguette' },
                { label: 'Breads', disabled: shelf === 'Breads' },
              ),
              Counter.with({ picked: 'Cupcake' }, { label: 'Cakes', disabled: shelf === 'Cakes' }),
            ),
          )
          .addActionRowComponents<StringSelectMenuBuilder>((row) =>
            row.addComponents(
              PickItem.with(
                {},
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
          )
          .addActionRowComponents<ButtonBuilder>((row) =>
            row.addComponents(
              Buy.with(
                { picked },
                { label: `Buy for ${price} coins`, disabled: bag.coins < price },
              ),
              Sell.with(
                { picked },
                { label: `Sell for ${sellPrice} coins`, disabled: !bag.items[picked] },
              ),
            ),
          ),
      ],
    };
  }
}

export class PickItem extends StringSelect {
  id = 'pick-item';
  choices = items.map(({ name }) => name);

  async run(
    interaction: StringSelect.Interaction<PickItem>,
    [picked]: StringSelect.Values<PickItem>,
  ) {
    await Counter.update(interaction, { picked: picked! });
  }
}

export class Buy extends Button {
  id = 'buy';
  label = 'Buy';
  override style = ButtonStyle.Success;
  override state = { picked: String };

  async run(interaction: Button.Interaction<Buy>, { picked }: Button.State<Buy>) {
    const { price } = items.find(({ name }) => name === picked)!;

    // If the balance changed, the purchase can fail. Refresh the shop with the current balance
    await changeBags(
      { userId: interaction.user.id, item: 'coins', by: -price },
      { userId: interaction.user.id, item: picked, by: 1 },
    );
    await Counter.update(interaction, { picked });
  }
}

export class Sell extends Button {
  id = 'sell';
  label = 'Sell';
  override style = ButtonStyle.Danger;
  override state = { picked: String };

  async run(interaction: Button.Interaction<Sell>, { picked }: Button.State<Sell>) {
    const { sellPrice } = items.find(({ name }) => name === picked)!;

    await changeBags(
      { userId: interaction.user.id, item: picked, by: -1 },
      { userId: interaction.user.id, item: 'coins', by: sellPrice },
    );
    await Counter.update(interaction, { picked });
  }
}
