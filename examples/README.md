# Examples

Small bots that do one job, each with one way to run it. They all share one `.env`.

## With @someone

| Example                                            | What it is                                                  | Try              | Uses                         |
| -------------------------------------------------- | ----------------------------------------------------------- | ---------------- | ---------------------------- |
| [`atsomeone-suggestions`](./atsomeone-suggestions) | A suggestion box that people vote on and moderators approve | `/suggest`       | Commands, buttons and modals |
| [`atsomeone-message-log`](./atsomeone-message-log) | A log of deleted and edited messages, for moderators        | Delete a message | Gateway events and caching   |

## With @everyone

| Example                                            | What it is                                                  | Try                                          | Uses                                              |
| -------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------- |
| [`ateveryone-shop`](./ateveryone-shop)             | A bakery to buy from, with coins to earn and treats to give | `/shop`, `/daily`, `/give`                   | Views, menus, a database, cooldowns               |
| [`ateveryone-moderation`](./ateveryone-moderation) | Bans, kicks, timeouts, purging and slowmode                 | `/ban`, `/purge`, and **Time out** on a user | Permissions, middlewares, autocomplete            |
| [`ateveryone-tickets`](./ateveryone-tickets)       | Support tickets in private threads, in English and French   | `/ticket-panel`                              | Modals, threads, translations                     |
| [`ateveryone-giveaways`](./ateveryone-giveaways)   | Giveaways that pick a winner when time is up                | `/giveaway`, for `30s`                       | Tasks at a set time, a database, message commands |
| [`ateveryone-music`](./ateveryone-music)           | A music bot with search, a queue and a live player          | `/play`, in a voice channel                  | Voice, components v2, middlewares                 |

## Setting up

You only need to do this once:

1. In the [developer portal](https://discord.com/developers/applications), make a test application and invite it to a server with the `bot` and `applications.commands` scopes. It needs to be able to see channels and send messages.
2. Copy `.env.example` to `.env` in this folder, and fill it in.
3. From the root, run `pnpm install` and `pnpm build`.

Then follow the README of the one you want to run.

## Switching between them

Registering replaces every global command the application has. Those on Cloudflare have a `register` script, so run it again when you switch to one, or change its commands. `ateveryone-giveaways` and `ateveryone-music` register as they start.
