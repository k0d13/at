<p align="center">
  <img src="./assets/banner.svg" alt="@someone and @everyone" width="100%" />
</p>

# @someone and @everyone

> Build a Discord bot in TypeScript. Handle events directly with @someone, or give each command, button and event its own class with @everyone.

Both packages build on the discord.js core libraries. They run on Cloudflare Workers, Vercel, Bun, Deno and Node. Caching is opt-in, so a bot can handle HTTP interactions on demand.

> [!WARNING]
> Both projects are in early development. Some Discord features have partial support and APIs may change.

## Which one to use

[@someone](https://at.js.org/someone) is the Discord client. [@everyone](https://at.js.org/everyone) adds command routing, typed state and middleware on top of that same client.

|                    | @someone                                                    | @everyone                                                     |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------------------------- |
| Best fit           | Scripts, small bots and custom frameworks                   | Bots with commands, forms and interactive messages            |
| Entry point        | `Client`                                                    | `App` with an @someone client                                 |
| Events             | `client.on` listeners                                       | Event classes                                                 |
| Commands           | Register definitions through the client                     | Register classes with `ateveryone deploy`                     |
| Buttons and modals | Match custom IDs in a listener                              | Route clicks and submissions to classes with typed state      |
| Getting started    | [@someone quickstart](https://at.js.org/someone/quickstart) | [@everyone quickstart](https://at.js.org/everyone/quickstart) |

The npm names are `atsomeone` and `ateveryone`.

## Highlights

- Switch between [HTTP, gateway and relay events](https://at.js.org/someone/events) without rewriting listeners for shared events.
- Run the gateway on a server or in a [Cloudflare Durable Object](https://at.js.org/someone/durable-objects).
- Play or receive [voice audio](https://at.js.org/someone/voice) on hosts with UDP support.
- Infer command options, action state and modal fields from TypeScript classes.
- Build [views](https://at.js.org/everyone/views) with buttons that keep working after a restart. Each button carries its own state.
- Schedule [recurring posts and one-time reminders](https://at.js.org/everyone/tasks).

## Run an example

The [example bots](./examples) share a test application and [environment file](./examples#setting-up). The giveaway bot registers its commands at startup, replacing the application's global commands. It uses the gateway, so the test application's **Interactions Endpoint URL** must be empty.

```sh
pnpm install
pnpm build
pnpm -C examples/ateveryone-giveaways start
```

`/giveaway` opens a draw. A duration of `30s` is enough to test the **Enter** button and see the winner announcement.

## Make a bot

The [@everyone quickstart](https://at.js.org/everyone/quickstart) covers the Discord application, local testing and deployment. This Cloudflare Worker implements `/hug` and a **Hug back** button.

<details>
<summary>Full example with TypeScript and Wrangler</summary>

```sh
pnpm add ateveryone atsomeone @atsomeone/http discord-api-types
pnpm add -D wrangler
```

The bot token and public key come from the [Discord developer portal](https://discord.com/developers/applications). Keep `.env` out of version control.

```sh title=".env"
DISCORD_TOKEN=
DISCORD_PUBLIC_KEY=
```

### Command and button

`Hug` registers `HugBack` in `actions`. The button carries the sender's ID so the click handler can mention both users.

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

### App entry point

```ts title="src/app.ts"
import { Interactions } from '@atsomeone/http/interactions';
import { App } from 'ateveryone';
import { Client, type Plugin } from 'atsomeone';
import { Hug } from './hug.ts';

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

### Worker configuration

```jsonc title="wrangler.jsonc"
{
  "name": "hug-bot",
  "main": "src/app.ts",
  "compatibility_date": "2026-12-17",
  // For process.env
  "compatibility_flags": ["nodejs_compat"],
}
```

### Registration and local testing

The first command replaces the application's global command list. The second starts a local Worker and prints a public tunnel URL.

```sh
pnpm ateveryone deploy src/app.ts
pnpm wrangler dev --tunnel --env-file .env
```

Discord verifies the **Interactions Endpoint URL** while the bot is running. Use the tunnel URL for local testing.

</details>

See [Hosting](https://at.js.org/everyone/hosting) for other runtimes.

## Packages

| Package                                                  | Description                                                             |
| -------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`atsomeone`](./packages/atsomeone)                      | The client, structures, managers and plugin support                     |
| [`@atsomeone/http`](./packages/atsomeone-http)           | HTTP interactions, webhook events and OAuth2 sign-in                    |
| [`@atsomeone/gateway`](./packages/atsomeone-gateway)     | Receives events over a WebSocket, relays them, and joins voice channels |
| [`ateveryone`](./packages/ateveryone)                    | App, commands, actions, middleware and registration CLI                 |
| [`@ateveryone/saykit`](./packages/ateveryone-saykit)     | Translates commands and actions with SayKit                             |
| [`@ateveryone/schedule`](./packages/ateveryone-schedule) | Runs tasks on a schedule, or once at a set time                         |

## Agent skills

The [@someone](./skills/atsomeone/SKILL.md) and [@everyone](./skills/ateveryone/SKILL.md) skills help coding agents use the right APIs for your bot. Both are available through the [skills CLI](https://skills.sh).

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

Build the workspace before running checks or examples. Packages import one another through `dist`.

Members prefixed with `~` are internal APIs shared between packages. TypeScript exposes them publicly, but they can change without notice.

[Turborepo](https://turbo.build/) runs workspace tasks. The repository includes [logos](./assets) and the [documentation site](./website).

```sh
pnpm --filter website dev
```

## Releasing

All packages share one version managed by [Changesets](https://github.com/changesets/changesets). For user-facing changes, run `pnpm changeset` and commit the generated file.

On `main`, the release workflow updates the **Pending Releases** pull request and publishes a `beta`. Merging that pull request publishes to npm and creates a tag and GitHub release. The `preview` label enables preview builds for individual pull requests.
