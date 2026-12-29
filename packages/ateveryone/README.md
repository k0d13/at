<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# ateveryone

> A Discord bot framework with a class for each command, button and event.

@everyone is for what your bot does. It runs on a client from [@someone](../atsomeone), over HTTP or the gateway.

- [Commands](../../website/content/everyone/commands.mdx), with typed options, autocomplete and subcommands
- [Actions](../../website/content/everyone/actions.mdx): the buttons, select menus and modals a command sends
- [Events](../../website/content/everyone/events.mdx), from any plugin of the client
- [Tasks](../../website/content/everyone/tasks.mdx), which run on a schedule
- [Middlewares](../../website/content/everyone/middlewares.mdx), which run around commands and actions
- [Linked roles](../../website/content/everyone/linked-roles.mdx), for servers to give to people who link their account
- [Extensions](../../website/content/everyone/extensions.mdx), which change a whole app, such as by [translating it](../ateveryone-saykit)
- Actions [inside builders](../../website/content/everyone/actions.mdx#in-a-builder) from `@discordjs/builders`
- `ateveryone deploy`, to [register commands and linked roles](../../website/content/everyone/command-registration.mdx)

## Install

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
```

For a bot that uses the gateway, swap `@atsomeone/http` for [`@atsomeone/gateway`](../atsomeone-gateway).

## Usage

```ts
import { Interactions } from '@atsomeone/http/interactions';
import { App, Button, Command, UserOption } from 'ateveryone';
import { Client } from 'atsomeone';
import { ComponentType } from 'discord-api-types/v10';

class Hug extends Command {
  name = 'hug';
  description = 'Hug someone';
  override options = { who: new UserOption({ description: 'Who to hug', required: true }) };
  override actions = [HugBack];

  async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    const button = HugBack.with({ from: interaction.user.id });
    await interaction.reply({
      content: `${interaction.user} hugs ${who}`,
      components: [{ type: ComponentType.ActionRow, components: [button] }],
    });
  }
}

class HugBack extends Button {
  id = 'hug-back';
  label = 'Hug back';
  override state = { from: String };

  async run(interaction: Button.Interaction<HugBack>, { from }: Button.State<HugBack>) {
    await interaction.update({
      content: `<@${from}> and ${interaction.user} hug`,
      components: [],
    });
  }
}

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
});
```

That is a whole bot, ready to be a Cloudflare Worker with `nodejs_compat` on. Tell Discord about its commands whenever they change:

```sh
ateveryone deploy src/app.ts
ateveryone deploy src/app.ts --guild 1234 # Only in one server, for testing
```

## Documentation

- [Quickstart](../../website/content/everyone/quickstart.mdx), then [the app](../../website/content/everyone/app.mdx)
- [Modals](../../website/content/everyone/modals.mdx), [permissions](../../website/content/everyone/permissions.mdx) and [cooldowns](../../website/content/everyone/cooldowns.mdx)
- [Hosting](../../website/content/everyone/hosting.mdx)
- [API reference](../../website/content/everyone/api/ateveryone.mdx) and [registering commands](../../website/content/everyone/command-registration.mdx)
- [Examples](../../examples)
