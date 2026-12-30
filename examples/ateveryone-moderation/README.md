# A moderation bot

The tools that moderators use most, for only the people who may use them. Start with [ban.ts](./src/ban.ts).

| Use                           | For                                                       |
| ----------------------------- | --------------------------------------------------------- |
| `/ban`                        | Banning someone, and deleting what they sent              |
| `/unban`                      | Finding someone who is banned, and letting them back in   |
| `/kick`                       | Removing someone, who can join again                      |
| **Apps > Time out** on a user | Stopping someone from talking for a while, or ending that |
| `/purge`                      | Deleting the last messages, or only those from one person |
| `/slowmode`                   | Making people wait between messages                       |

Anything done to a person is said in the channel. The audit log has it too, with who asked and why.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot also needs these permissions, and says so without them: Ban Members, Kick Members, Timeout Members, Manage Messages, Read Message History and Manage Channels. Its role has to be above those of the people it moderates.

```sh
pnpm -C examples/ateveryone-moderation register   # tell Discord about the commands
pnpm -C examples/ateveryone-moderation start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

## Where to look

| Concern                                   | Where                |
| ----------------------------------------- | -------------------- |
| Options with choices                      | `src/ban.ts`         |
| Suggesting options as someone types       | `src/unban.ts`       |
| A user command, and a modal that it opens | `src/time-out.ts`    |
| Taking time to answer                     | `src/purge.ts`       |
| Refusing people without a permission      | `src/permissions.ts` |
| Comparing whose role is higher            | `src/outranks.ts`    |

## Who can use them

Each command says who it is for twice. `defaultMemberPermissions` hides it from everyone else, but a server's admins can change that. The middlewares always run, in this order:

1. `UserCan` checks the person, so that someone who may not use a command never hears what the bot is missing.
2. `BotCan` checks the bot.
3. `Outranks` checks that both have a higher role than who was picked. Permissions say nothing about that, so without it one moderator could ban another.

The form of **Time out** has its own `UserCan`, as it does not get those of the command that opened it.

## What Discord does not allow

- Nobody can time out an administrator, even with a higher role. The app does not respond then, so catch that if you want to say more.
- Messages older than two weeks can only be deleted one by one, so `/purge` leaves them. It leaves pinned ones too.

Further reading: [commands](https://at.js.org/everyone/commands), [modals](https://at.js.org/everyone/modals) and [permissions](https://at.js.org/everyone/permissions).
