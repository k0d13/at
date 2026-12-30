<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# ateveryone

> A Discord bot framework with a class for each command, button and event.

@everyone is for what your bot does. It runs on a client from [@someone](../atsomeone), over HTTP or the gateway.

- [Commands](https://at.js.org/everyone/commands), with typed options, autocomplete and subcommands
- [Actions](https://at.js.org/everyone/actions): the buttons, select menus and modals a command sends
- [Views](https://at.js.org/everyone/views), messages made from their state, with buttons that never run out
- [Events](https://at.js.org/everyone/events), from any plugin of the client
- [Middlewares](https://at.js.org/everyone/middlewares), which run around commands and actions
- [Linked roles](https://at.js.org/everyone/linked-roles), for servers to give to people who link their account
- [Plugins](https://at.js.org/everyone/plugins), which change a whole app, such as by [translating it](../ateveryone-saykit), or [running tasks at set times](../ateveryone-schedule), and can run around everything it does
- Actions [inside builders](https://at.js.org/everyone/actions#in-a-builder) from `@discordjs/builders`
- `ateveryone deploy`, to [register commands and linked roles](https://at.js.org/everyone/command-registration)

## Install

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
```

For a bot that uses the gateway, swap `@atsomeone/http` for [`@atsomeone/gateway`](../atsomeone-gateway).

## Usage

```ts
import { Interactions } from '@atsomeone/http/interactions';
import { App, Button, Command, UserOption } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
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

export const app = new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
});

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
};
```

That is a whole bot, ready to be a Cloudflare Worker with `nodejs_compat` on. Tell Discord about its commands whenever they change:

```sh
ateveryone deploy src/app.ts
ateveryone deploy src/app.ts --guild 1234 # Only in one server, for testing
```

## Documentation

- [Quickstart](https://at.js.org/everyone/quickstart), then [the app](https://at.js.org/everyone/app)
- [Modals](https://at.js.org/everyone/modals), [permissions](https://at.js.org/everyone/permissions) and [cooldowns](https://at.js.org/everyone/cooldowns)
- [Hosting](https://at.js.org/everyone/hosting)
- [API reference](https://at.js.org/everyone/api/ateveryone) and [registering commands](https://at.js.org/everyone/command-registration)
- [Examples](../../examples)
