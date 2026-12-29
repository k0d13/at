# A bit of everything you can do with commands

Five commands, each for a different feature. The shortest is [hug.ts](./src/hug.ts), so start there.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-commands register   # tell Discord about the commands
pnpm -C examples/ateveryone-commands start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

| Try                               | What it shows                                 | Where                |
| --------------------------------- | --------------------------------------------- | -------------------- |
| `/hug`                            | Options, and a command only for servers       | `src/hug.ts`         |
| `/time`                           | Suggesting options as someone types           | `src/time.ts`        |
| `/random coin` and `/random dice` | Subcommands, and options with a default       | `src/random.ts`      |
| `/slowmode`                       | Checking permissions, of the user and the bot | `src/slowmode.ts`    |
| Right click a user, then **Apps** | User commands                                 | `src/account-age.ts` |

`/slowmode` needs the bot to have Manage Channels, and says so without it.

## Two ways to be refused

`/slowmode` has a middleware for each: `ManagersOnly` for the person, and `BotCanManage` for the bot. They run in the order they are listed, so someone who may not use the command never hears about what the bot is missing. Each has its own `denied`, as @everyone never says anything for you.

Further reading: [commands](../../website/content/everyone/commands.mdx) and [middlewares](../../website/content/everyone/middlewares.mdx).
