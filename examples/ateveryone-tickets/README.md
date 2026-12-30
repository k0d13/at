# Support tickets in English and French

`/ticket-panel` puts a button in a channel for people to ask for help. It asks what is wrong, then opens a private thread for that person and the staff, with a button to close it. Everything it says is translated with [SayKit](https://saykit.js.org), so people get it in the language of their Discord. Start in [ticket.ts](./src/ticket.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot also needs the Send Messages, Create Private Threads, Send Messages in Threads and Manage Threads permissions, and says so without them.

```sh
pnpm -C examples/ateveryone-tickets register   # tell Discord about the commands
pnpm -C examples/ateveryone-tickets start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then use `/ticket-panel` with the role of your staff, and press the button. Change your Discord to French, and press it again.

## Who can see a ticket

Whoever opened it, the staff, and anyone with the Manage Threads permission in the channel. Each ticket mentions the role you picked, which is what adds the staff to it. So the role has to be one that anyone can mention, or the bot needs the Mention Everyone permission.

There is no database. Each ticket is only a thread, and the role is kept in the button of the panel. To change it, delete the panel and make another.

## Which language

People get their own language, apart from in the panel. Everyone reads that, so it is in the language of the server.

## Changing the text

Edit a message in `src`, then extract it:

```sh
pnpm -C examples/ateveryone-tickets extract
```

This adds it to `src/locales/en.json`. Translate what is new in `fr.json`, and register again if it was part of a command.

## Where to look

| Concern                             | Where                             |
| ----------------------------------- | --------------------------------- |
| Posting the panel                   | `src/ticket-panel.ts`             |
| Asking what is wrong                | `TicketForm`, in `src/ticket.ts`  |
| Opening the thread                  | its `run`, in `src/ticket.ts`     |
| Closing it                          | `CloseTicket`, in `src/ticket.ts` |
| The languages, and which is current | `src/i18n.ts`                     |
| Turning translations on for the app | `extensions`, in `src/index.ts`   |
| Where messages are found and kept   | `saykit.config.ts`                |
| Compiling them                      | `tsdown.config.ts`                |

## Why it needs a build

SayKit turns each message into a lookup as the code is compiled. The other examples run their TypeScript as it is, but this one runs `dist/index.mjs`. Wrangler and `register` both build it first, so there is nothing more to do.

Further reading: [translations](https://at.js.org/everyone/translations) and [modals](https://at.js.org/everyone/modals).
