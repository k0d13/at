import { Client, Interaction, Plugin } from 'atsomeone';
import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ComponentType,
  GatewayDispatchEvents,
  InteractionType,
} from 'discord-api-types/v10';
import { describe, expect, it, vi } from 'vitest';
import { App, Button, Command, Middleware, StringOption } from '#/index.js';

const ran = vi.fn();

/** Where interactions would come from. */
class Source extends Plugin<{ [GatewayDispatchEvents.InteractionCreate]: [Interaction] }> {
  setup() {}
}

const create = () => new Client({ env: { token: 'token' }, plugins: [new Source()] });

class Stop extends Middleware {
  async run() {}
}

class HugBack extends Button {
  id = 'hug-back';
  label = 'Hug back';
  override state = { from: String, count: Number };

  run(_interaction: Button.Interaction<HugBack>, state: Button.State<HugBack>) {
    ran(state);
  }
}

class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = { who: new StringOption({ description: 'Who to hug', required: true }) };
  override actions = [HugBack];

  run(_interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    ran(who);
  }
}

class Refused extends Command {
  name = 'refused';
  description = 'Never runs';
  override middlewares = [Stop];

  run() {
    ran('refused');
  }
}

/** Hand an interaction to an app, as a plugin would. Nothing here answers, so nothing is sent. */
async function use(data: object) {
  ran.mockClear();
  const client = create();
  new App({ client, commands: [Hug, Refused] });

  const interaction = Interaction.create(client, {
    id: '1',
    application_id: '2',
    token: 'token',
    version: 1,
    locale: 'en-GB',
    entitlements: [],
    app_permissions: '0',
    user: { id: '3', username: 'biscuit', discriminator: '0', avatar: null, global_name: null },
    ...data,
  } as any);
  await client.emit(GatewayDispatchEvents.InteractionCreate, interaction);
}

const command = (name: string, options: object[] = []) => ({
  type: InteractionType.ApplicationCommand,
  data: { id: '4', type: ApplicationCommandType.ChatInput, name, options },
});

describe('App', () => {
  it('runs a command with its options', async () => {
    const who = { type: ApplicationCommandOptionType.String, name: 'who', value: 'Rusk' };
    await use(command('hug', [who]));

    expect(ran.mock.calls).toEqual([['Rusk']]);
  });

  it('stops at a middleware that does not carry on', async () => {
    await use(command('refused'));

    expect(ran).not.toHaveBeenCalled();
  });

  it('gives a button back the state it was sent with', async () => {
    const state = { from: '1234567890123456789', count: 3 };
    const sent = HugBack.with(state).toJSON() as { custom_id: string };
    await use({
      type: InteractionType.MessageComponent,
      data: { component_type: ComponentType.Button, custom_id: sent.custom_id },
      message: { id: '5', channel_id: '6', attachments: [], embeds: [], components: [] },
    });

    expect(ran.mock.calls).toEqual([[state]]);
  });

  it('describes its commands as Discord takes them', async () => {
    const app = new App({ client: create(), commands: [Hug] });

    expect(await app.describe()).toMatchObject([
      {
        name: 'hug',
        description: 'Hug someone',
        options: [{ name: 'who', type: ApplicationCommandOptionType.String, required: true }],
      },
    ]);
  });
});

describe('state', () => {
  it.each(['a:b', '100%', '+1', '', '🫂'])('keeps %j whole', (from) => {
    const action = new HugBack();

    expect(action['~state'](action['~customId']({ from, count: 1 }))).toEqual({ from, count: 1 });
  });

  it('throws for more than fits', () => {
    expect(() => HugBack.with({ from: 'a'.repeat(100), count: 1 })).toThrow(RangeError);
  });
});
