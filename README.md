<p align="center">
  <img src="./assets/banner.svg" alt="@someone and @everyone" width="100%" />
</p>

# @someone and @everyone

> Two Discord frameworks for TypeScript, serverless first, built on the discord.js core packages.

- **@someone** talks to Discord. It has the client, and a class for everything Discord sends.
- **@everyone** is for what your bot does. Each command and button is a class, with middlewares around it, such as for who can use it.

@everyone runs on an @someone client, and @someone works just as well without it. Neither keeps anything between events unless asked, so they suit serverless first.

In code they are `atsomeone` and `ateveryone`, as npm keeps `@` for scopes.

> [!WARNING]
> Both are early. Each covers a lot of Discord, but only some of each part, and anything can change.

## Highlights

- The same `client.on` for events over HTTP, the gateway or a relay
- Runs on Cloudflare Workers, Vercel, Bun, Deno and Node
- A gateway that also runs in a Durable Object, so there is no server to keep
- Voice channels, to play audio or listen
- Options, state and modal fields typed from the class they are on
- Buttons that remember things without a database
- Nothing cached unless you ask

The documentation is at [at.js.org](https://at.js.org):

- **@someone:** [introduction](https://at.js.org/someone), [quickstart](https://at.js.org/someone/quickstart)
- **@everyone:** [introduction](https://at.js.org/everyone), [quickstart](https://at.js.org/everyone/quickstart)
- [Examples](./examples) of both

## Run an example

Fill in `examples/.env` [as described here](./examples#setting-up), then from the root:

```sh
pnpm install
pnpm build
pnpm -C examples/ateveryone-events start
```

Make a text channel in your server, and the bot says **First!** in it.

## Make a bot

This one has a `/hug` command, and runs on Cloudflare Workers. Start with an application from the [developer portal](https://discord.com/developers/applications), in a server you can test in.

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
pnpm add -D wrangler
```

Put its token and public key in `.env`:

```sh title=".env"
DISCORD_TOKEN=
DISCORD_PUBLIC_KEY=
```

A command is a class. List the buttons it sends in `actions`, so that they are answered.

```ts title="src/hug.ts"
import { Button, Command, UserOption } from 'ateveryone';
import { ComponentType } from 'discord-api-types/v10';

export class Hug extends Command {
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

export class HugBack extends Button {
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
```

The app puts it together:

```ts title="src/app.ts"
import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { Hug } from './hug.ts';

export default new App({
  client: () =>
    new Client({
      env: { token: process.env.DISCORD_TOKEN, publicKey: process.env.DISCORD_PUBLIC_KEY },
      plugins: [new Interactions()],
    }),
  commands: [Hug],
});
```

An app can be what a worker exports, so all that is left is to tell Wrangler about it:

```jsonc title="wrangler.jsonc"
{
  "name": "hug-bot",
  "main": "src/app.ts",
  "compatibility_date": "2026-12-17",
  // For process.env
  "compatibility_flags": ["nodejs_compat"],
}
```

Tell Discord about the command, then start the bot:

```sh
pnpm ateveryone deploy src/app.ts
pnpm wrangler dev --tunnel --env-file .env
```

This prints a temporary public address. In the developer portal, set it as the Interactions Endpoint URL, then try `/hug`.

To run it somewhere else, see [hosting](https://at.js.org/everyone/hosting).

## Which one to use

|                 | @someone                                | @everyone                                  |
| --------------- | --------------------------------------- | ------------------------------------------ |
| You write       | Listeners, with `client.on`             | A class for each command, button and event |
| You start with  | `new Client()`                          | `new App()`, given a client                |
| Commands        | Built and registered by you             | Registered with `ateveryone deploy`        |
| Buttons, modals | Matched by custom id, in your own code  | Matched for you, with typed state          |
| Good for        | Small bots, scripts, your own framework | Bots with more than a few commands         |

## Examples

| Example                                                           | Runs on            | Read it for                                        |
| ----------------------------------------------------------------- | ------------------ | -------------------------------------------------- |
| [`atsomeone-gateway`](./examples/atsomeone-gateway)               | Node               | Events over the gateway, and what a cache is for   |
| [`atsomeone-interactions`](./examples/atsomeone-interactions)     | Cloudflare Workers | Commands, buttons and modals without @everyone     |
| [`atsomeone-relay`](./examples/atsomeone-relay)                   | Node and Workers   | Gateway events in a serverless bot                 |
| [`atsomeone-durable-object`](./examples/atsomeone-durable-object) | Durable Objects    | The gateway with no server                         |
| [`ateveryone-commands`](./examples/ateveryone-commands)           | Cloudflare Workers | Options, autocomplete, subcommands and permissions |
| [`ateveryone-actions`](./examples/ateveryone-actions)             | Cloudflare Workers | Buttons, select menus, modals and views            |
| [`ateveryone-shop`](./examples/ateveryone-shop)                   | Cloudflare Workers | A whole shop in one message, with a view           |
| [`ateveryone-events`](./examples/ateveryone-events)               | Node               | Event classes                                      |
| [`ateveryone-giveaways`](./examples/ateveryone-giveaways)         | Node               | Running something on a schedule                    |
| [`ateveryone-voice`](./examples/ateveryone-voice)                 | Node               | Playing audio in a voice channel, and a status     |
| [`ateveryone-cooldowns`](./examples/ateveryone-cooldowns)         | Cloudflare Workers | Writing a middleware                               |
| [`ateveryone-linked-roles`](./examples/ateveryone-linked-roles)   | Cloudflare Workers | A role for people who link their account           |
| [`ateveryone-saykit`](./examples/ateveryone-saykit)               | Cloudflare Workers | A bot in English and French                        |

## Packages

| Package                                              | Description                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| [`atsomeone`](./packages/atsomeone)                  | The client, structures, managers and plugin support                     |
| [`@atsomeone/http`](./packages/atsomeone-http)       | Receives interactions and webhook events over HTTP                      |
| [`@atsomeone/gateway`](./packages/atsomeone-gateway) | Receives events over a WebSocket, relays them, and joins voice channels |
| [`ateveryone`](./packages/ateveryone)                | The app, commands and actions, and the command line                     |
| [`@ateveryone/saykit`](./packages/ateveryone-saykit) | Translates commands and actions with SayKit                             |

## Agent skills

Coding agents tend to write discord.js, so there is a [skill](https://skills.sh) for each framework that teaches them this instead. You can read them in [`skills`](./skills):

```sh
npx skills add k0d13/at
```

## Development

```sh
pnpm install
pnpm build      # build all packages
pnpm check      # type-check packages and examples
pnpm test run   # run the tests once
pnpm coverage   # run them with coverage
pnpm lint       # oxlint
pnpm format     # oxfmt
```

Build first: packages import each other through `dist`.

Members that start with `~` are for the packages here to use between themselves. They are public to TypeScript, and sort last in autocomplete, but can change at any time.

The repo uses [Turborepo](https://turbo.build/) to run tasks. The logos are in [`assets`](./assets), and [the documentation site](https://at.js.org) is in [`website`](./website):

```sh
pnpm --filter website dev
```

## Releasing

Every package has the same version, and [Changesets](https://github.com/changesets/changesets) looks after it:

1. Run `pnpm changeset` with a change that people should hear about, and commit the file it makes.
2. Once it is on `main`, a pull request called **Pending Releases** opens, or is updated. A `beta` of what is waiting is published too.
3. Merge that to publish to npm, with a tag and a GitHub release.

To try a pull request before then, give it the `preview` label.
