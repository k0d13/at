# Examples

One for each big feature. They all share one `.env`, and each has one way to run it.

| Example                                            | What it shows                                                       | Try                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [`bitzer-gateway`](./bitzer-gateway)               | Events over the gateway, and caching                                | Rename a text channel                                                           |
| [`bitzer-interactions`](./bitzer-interactions)     | Commands, buttons and modals over HTTP, without Maclary             | `/colour`                                                                       |
| [`bitzer-relay`](./bitzer-relay)                   | Gateway events in a serverless bot                                  | Make a text channel                                                             |
| [`bitzer-durable-object`](./bitzer-durable-object) | The gateway on Cloudflare, with no server                           | Make a text channel                                                             |
| [`maclary-commands`](./maclary-commands)           | Options, autocomplete, subcommands, user commands and preconditions | `/hug`, `/time`, `/random`, `/slowmode`, or right click a user and look in Apps |
| [`maclary-actions`](./maclary-actions)             | Buttons, select menus and modals                                    | `/colour`                                                                       |
| [`maclary-events`](./maclary-events)               | Event classes, over the gateway                                     | Make a text channel                                                             |
| [`maclary-cooldowns`](./maclary-cooldowns)         | An extension                                                        | `/cookie` twice                                                                 |
| [`maclary-saykit`](./maclary-saykit)               | Translations                                                        | `/hug`, with your Discord in French                                             |

## Setting up

You only need to do this once:

1. In the [developer portal](https://discord.com/developers/applications), make a test application and invite it to a server with the `bot` and `applications.commands` scopes. It needs to be able to see channels and send messages. `/slowmode` also needs Manage Channels, and says so without it.
2. Copy `.env.example` to `.env` in this folder, and fill it in.
3. From the root, run `pnpm install` and `pnpm build`.

## Running one

Go to its folder and run `pnpm start`. That is all for `bitzer-gateway`, `bitzer-relay` and `maclary-events`.

`bitzer-durable-object` is started by a schedule, which does not run on your machine. So once it is running, open <http://localhost:8791/cdn-cgi/handler/scheduled> to start it yourself.

The rest have commands, and run as a Cloudflare Worker on your machine:

1. Run `pnpm register`, and again whenever its commands change. This replaces every global command the application has, so also do it when you switch to another example.
2. Run `pnpm start`, which prints a temporary public address.
3. In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

After changing any text in `maclary-saykit`, run `pnpm extract` and translate what is new in `src/locales/fr.json`.
