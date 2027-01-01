# A suggestion box

`/suggest` opens a form and posts the submission for a reaction vote. Members with **Manage Server** can approve or decline it and give a reason. The bot counts votes when the decision is submitted. The message itself stores the suggestion.

One @someone listener in [suggest.ts](./src/suggest.ts) routes commands, buttons and modal submissions. The bot builds the form with `@discordjs/builders`. For the same pattern with separate @everyone classes, see [support tickets](../tickets).

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands. The bot also needs **View Channel**, **Add Reactions** and **Read Message History**.

```sh
pnpm -C examples/suggestions register
pnpm -C examples/suggestions start
```

Wrangler prints a new tunnel URL on each start. Set it as the **Interactions Endpoint URL** in the developer portal while the bot is running.

## Source guide

| Feature                            | Implementation                              |
| ---------------------------------- | ------------------------------------------- |
| Per-request Worker client          | [`src/index.ts`](./src/index.ts)            |
| Command registration               | [`src/register.ts`](./src/register.ts)      |
| Suggestion form                    | `isCommand`                                 |
| Posting and initial reactions      | `isModalSubmit` for `suggestion`            |
| Moderator access and decision form | `isMessageComponent`                        |
| Vote count and final message       | `isModalSubmit` for `approve` and `decline` |

Related guides · [`@atsomeone/http`](../../packages/someone-http) and [payloads](https://at.js.org/someone/messages).
