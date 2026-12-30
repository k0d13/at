# Examples

Each bot focuses on one feature and includes its own run command and source guide. All examples share `examples/.env`.

## With @someone

| Example                                            | Description                                     | Try              | Uses                         |
| -------------------------------------------------- | ----------------------------------------------- | ---------------- | ---------------------------- |
| [`atsomeone-suggestions`](./atsomeone-suggestions) | Suggestions with voting and moderator approval  | `/suggest`       | Commands, buttons and modals |
| [`atsomeone-message-log`](./atsomeone-message-log) | A moderation log of message edits and deletions | Delete a message | Gateway events and caching   |

## With @everyone

| Example                                            | Description                                               | Try                                          | Uses                                         |
| -------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| [`ateveryone-shop`](./ateveryone-shop)             | A bakery with daily rewards and item trading              | `/shop`, `/daily`, `/give`                   | Views, menus, a database, cooldowns          |
| [`ateveryone-moderation`](./ateveryone-moderation) | Bans, kicks, timeouts, purging and slowmode               | `/ban`, `/purge`, and **Time out** on a user | Permissions, middleware, autocomplete        |
| [`ateveryone-tickets`](./ateveryone-tickets)       | Support tickets in private threads, in English and French | `/ticket-panel`                              | Modals, threads, translations                |
| [`ateveryone-giveaways`](./ateveryone-giveaways)   | Timed draws with automatic winner announcements           | `/giveaway`, for `30s`                       | One-time tasks, a database, message commands |
| [`ateveryone-music`](./ateveryone-music)           | A music bot with search, a queue and a live player        | `/play`, in a voice channel                  | Voice, Components V2, middleware             |
| [`ateveryone-hosting`](./ateveryone-hosting)       | One reminder bot across multiple hosts                    | `/remind`                                    | Scheduling, HTTP, gateway and relay          |

## Setting up

Use a dedicated test application. Registering an example replaces the application's global command list.

1. Create an application in the [developer portal](https://discord.com/developers/applications). Invite it to a test server with the `bot` and `applications.commands` scopes, plus **View Channel** and **Send Messages** permissions.
2. Copy [`examples/.env.example`](./.env.example) to `examples/.env`. Fill in the bot token and public key.
3. From the root, run `pnpm install` and `pnpm build`.

Each example's README lists any additional permissions, intents and host requirements.

## Switching between examples

- **HTTP interactions** — run the example's `register` script when switching bots or changing command definitions. Set the **Interactions Endpoint URL** to the current public URL.
- **Gateway interactions** — clear the **Interactions Endpoint URL** so Discord delivers commands over the gateway. The giveaway and music bots register commands at startup.
- **Hosting comparison** — the [hosting example](./ateveryone-hosting) uses one command definition across hosts.
