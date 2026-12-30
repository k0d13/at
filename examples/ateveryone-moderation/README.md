# A moderation bot

Moderation commands check the caller's permissions, the bot's permissions and, where relevant, role hierarchy. [The ban command](./src/ban.ts) combines all three checks.

| Use                 | For                                                    |
| ------------------- | ------------------------------------------------------ |
| `/ban`              | Ban a user and optionally delete recent messages       |
| `/unban`            | Search for a banned user and lift the ban              |
| `/kick`             | Remove a member without preventing them from rejoining |
| **Apps > Time out** | Start or end a member's timeout                        |
| `/purge`            | Delete recent messages, optionally filtered by author  |
| `/slowmode`         | Set the minimum interval between messages              |

The bot reports actions in the channel and includes the caller and reason in the audit log.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands.

The full command set requires **Ban Members**, **Kick Members**, **Timeout Members**, **Manage Messages**, **Read Message History** and **Manage Channels**. The bot's highest role must outrank the members it moderates.

```sh
pnpm -C examples/ateveryone-moderation register
pnpm -C examples/ateveryone-moderation start
```

Wrangler prints a new tunnel URL on each start. Set it as the **Interactions Endpoint URL** in the developer portal while the bot is running.

## Source guide

| Feature                            | Implementation                               |
| ---------------------------------- | -------------------------------------------- |
| Options with choices               | [`src/ban.ts`](./src/ban.ts)                 |
| Autocomplete for banned users      | [`src/unban.ts`](./src/unban.ts)             |
| User context menu and timeout form | [`src/time-out.ts`](./src/time-out.ts)       |
| Deferred replies                   | [`src/purge.ts`](./src/purge.ts)             |
| Permission checks                  | [`src/permissions.ts`](./src/permissions.ts) |
| Role hierarchy                     | [`src/outranks.ts`](./src/outranks.ts)       |

## Visibility and enforcement

`defaultMemberPermissions` controls default visibility. Server admins can override it. Middleware enforces access whenever a command runs.

`UserCan` checks the caller and `BotCan` checks the bot. For commands targeting a member, `Outranks` also checks that both have a higher role than the target.

Related guides · [commands](https://at.js.org/everyone/commands), [modals](https://at.js.org/everyone/modals) and [permissions](https://at.js.org/everyone/permissions).
