<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# ateveryone

> A Discord bot framework with a class for each command, button and event.

@everyone routes Discord interactions to TypeScript classes. Define a command's options or a button's state once and TypeScript infers what the handler receives. The same classes work over HTTP and the gateway through [@someone](../atsomeone).

- [Commands](https://at.js.org/everyone/commands) support typed options, autocomplete and subcommands.
- [Buttons, menus and modals](https://at.js.org/everyone/actions) carry their own state. Actions also work [inside Discord builders](https://at.js.org/everyone/actions#in-a-builder).
- [Views](https://at.js.org/everyone/views) turn state into interactive messages. Tabs and pagination keep working after a restart.
- [Middleware](https://at.js.org/everyone/middlewares) applies access checks and cooldowns to commands and actions.
- [Event classes](https://at.js.org/everyone/events) handle events from any client plugin.
- [App plugins](https://at.js.org/everyone/plugins) add features such as [translations](../ateveryone-saykit) and [scheduled tasks](../ateveryone-schedule).
- `ateveryone deploy` [registers commands](https://at.js.org/everyone/command-registration) and [linked role requirements](https://at.js.org/everyone/linked-roles) from your classes.

## Install

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
```

For gateway delivery, use [`@atsomeone/gateway`](../atsomeone-gateway) in place of `@atsomeone/http`.

## Usage

This Cloudflare Worker handles `/hug` and its **Hug back** button. The button stores the original sender's ID, so a later click can mention both users.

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

Workers need `nodejs_compat` for `process.env`. The [quickstart](https://at.js.org/everyone/quickstart) covers credentials and the HTTP endpoint.

## Command registration

Registration replaces the command list globally or in one server. Changes to names, descriptions and options require registration. Changes confined to `run` only require a code deployment.

```sh
pnpm ateveryone deploy src/app.ts --dry-run    # Preview changes
pnpm ateveryone deploy src/app.ts --guild 1234 # Register in a test server
pnpm ateveryone deploy src/app.ts              # Register globally
```

## Documentation

- [Quickstart](https://at.js.org/everyone/quickstart) and [app configuration](https://at.js.org/everyone/app)
- [Modals](https://at.js.org/everyone/modals), [permissions](https://at.js.org/everyone/permissions) and [cooldowns](https://at.js.org/everyone/cooldowns)
- [Hosting](https://at.js.org/everyone/hosting)
- [API reference](https://at.js.org/everyone/api/ateveryone) and [registering commands](https://at.js.org/everyone/command-registration)
- [Examples](../../examples)
