# Support tickets in English and French

`/ticket-panel` posts a button that opens a support form. [TicketForm](./src/ticket.ts) creates a private thread for the requester and staff, with a button to close the ticket. [SayKit](https://saykit.js.org) selects English or French based on the user's Discord locale.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands. The bot also needs **Send Messages**, **Create Private Threads**, **Send Messages in Threads** and **Manage Threads**.

```sh
pnpm -C examples/ateveryone-tickets register
pnpm -C examples/ateveryone-tickets start
```

Wrangler prints a new tunnel URL on each start. Set it as the **Interactions Endpoint URL** in the developer portal while the bot is running.

The staff role passed to `/ticket-panel` determines who receives new tickets.

## Who can see a ticket

The requester, staff and members with **Manage Threads** can see the ticket. The bot adds staff by mentioning their role in the thread. The role must be mentionable or the bot must have **Mention Everyone**.

## Translations

The extraction script collects strings from `src`.

```sh
pnpm -C examples/ateveryone-tickets extract
```

New strings appear in `src/locales/en.json`. Their French translations belong in `src/locales/fr.json`. Changes to command names, descriptions or options require registration again.

## Source guide

| Feature                         | Implementation                                      |
| ------------------------------- | --------------------------------------------------- |
| Ticket panel                    | [`src/ticket-panel.ts`](./src/ticket-panel.ts)      |
| Form fields and thread creation | `TicketForm` in [`src/ticket.ts`](./src/ticket.ts)  |
| **Close ticket** button         | `CloseTicket` in [`src/ticket.ts`](./src/ticket.ts) |
| Locale selection                | [`src/i18n.ts`](./src/i18n.ts)                      |
| SayKit plugin                   | [`src/index.ts`](./src/index.ts)                    |
| String extraction               | `saykit.config.ts`                                  |
| Build configuration             | `tsdown.config.ts`                                  |

Related guides · [translations](https://at.js.org/everyone/translations) and [modals](https://at.js.org/everyone/modals).
