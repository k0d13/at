# A suggestion box

`/suggest` opens a form, and posts what someone writes for others to vote on. Whoever manages the server can then approve or decline it, and say why. The votes are counted when they do. There is no database, as each suggestion is only its message. Start in [suggest.ts](./src/suggest.ts), where one listener answers everything.

It uses @someone by itself, with builders from `@discordjs/builders`. With @everyone, each part has a class of its own. Compare it with [`ateveryone-tickets`](../ateveryone-tickets), which also has a form and a button, to see what that does for you.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot also needs the View Channel, Add Reactions and Read Message History permissions, and says so without them.

```sh
pnpm -C examples/atsomeone-suggestions register   # tell Discord about the command
pnpm -C examples/atsomeone-suggestions start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/suggest`, and press **Approve** on what it posts.

## Where to look

| Concern                                        | Where                                  |
| ---------------------------------------------- | -------------------------------------- |
| A client for each request, which Workers needs | `src/index.ts`                         |
| Registering a command without a command line   | `src/register.ts`                      |
| Opening the form                               | `isCommand`                            |
| Posting the suggestion, and reacting to it     | `isModal`, for `suggestion`            |
| Checking who pressed, and asking why           | `isComponent`                          |
| Counting the votes, and editing the message    | `isModal`, for `approve` and `decline` |

Further reading: [`@atsomeone/http`](../../packages/atsomeone-http) and [payloads](https://at.js.org/someone/messages).
