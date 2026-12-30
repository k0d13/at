# Examples

One for each big feature, each with one way to run it. They all share one `.env`.

## With @someone

| Example                                                  | Read it for                                               | Try                 |
| -------------------------------------------------------- | --------------------------------------------------------- | ------------------- |
| [`atsomeone-gateway`](./atsomeone-gateway)               | Events over the gateway, and what a cache is for          | Delete a message    |
| [`atsomeone-interactions`](./atsomeone-interactions)     | Commands, buttons and modals over HTTP, without @everyone | `/colour`           |
| [`atsomeone-relay`](./atsomeone-relay)                   | Gateway events in a serverless bot                        | Make a text channel |
| [`atsomeone-durable-object`](./atsomeone-durable-object) | The gateway on Cloudflare, with no server                 | Make a text channel |

## With @everyone

| Example                                                | Read it for                                        | Try                                     |
| ------------------------------------------------------ | -------------------------------------------------- | --------------------------------------- |
| [`ateveryone-commands`](./ateveryone-commands)         | Options, autocomplete, subcommands and permissions | `/hug`, `/time`, `/random`, `/slowmode` |
| [`ateveryone-actions`](./ateveryone-actions)           | Buttons, select menus, modals and views            | `/colour`, `/colours`                   |
| [`ateveryone-shop`](./ateveryone-shop)                 | A whole shop in one message, with a view           | `/shop`                                 |
| [`ateveryone-events`](./ateveryone-events)             | Event classes, over the gateway                    | Make a text channel                     |
| [`ateveryone-giveaways`](./ateveryone-giveaways)       | Running something on a schedule                    | `/giveaway`, for one minute             |
| [`ateveryone-voice`](./ateveryone-voice)               | Audio in a voice channel, and a status             | `/play`, in a voice channel             |
| [`ateveryone-cooldowns`](./ateveryone-cooldowns)       | A middleware of your own                           | `/cookie` twice                         |
| [`ateveryone-linked-roles`](./ateveryone-linked-roles) | Linked roles, and people logging in                | `/bake`, then link your account         |
| [`ateveryone-saykit`](./ateveryone-saykit)             | Translations                                       | `/hug`, with your Discord in French     |

## Setting up

You only need to do this once:

1. In the [developer portal](https://discord.com/developers/applications), make a test application and invite it to a server with the `bot` and `applications.commands` scopes. It needs to be able to see channels and send messages.
2. Copy `.env.example` to `.env` in this folder, and fill it in.
3. From the root, run `pnpm install` and `pnpm build`.

Then follow the README of the one you want to run.

## Switching between them

Registering replaces every global command the application has. Those on Cloudflare have a `register` script, so run it again when you switch to one, or change its commands. `ateveryone-giveaways` and `ateveryone-voice` register as they start.
