# Examples

One for each big feature. They all share one `.env`, and each has one way to run it.

| Example                                        | What it shows                          | Try       |
| ---------------------------------------------- | -------------------------------------- | --------- |
| [`bitzer-interactions`](./bitzer-interactions) | Commands, buttons and modals over HTTP | `/colour` |

## Setting up

You only need to do this once:

1. In the [developer portal](https://discord.com/developers/applications), make a test application and invite it to a server with the `bot` and `applications.commands` scopes. It needs to be able to see channels and send messages.
2. Copy `.env.example` to `.env` in this folder, and fill it in.
3. From the root, run `pnpm install` and `pnpm build`.

## Running one

These run as a Cloudflare Worker on your machine. Go to the folder of one, then:

1. Run `pnpm register`, and again whenever its commands change. This replaces every global command the application has, so also do it when you switch to another example.
2. Run `pnpm start`, which prints a temporary public address.
3. In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.
