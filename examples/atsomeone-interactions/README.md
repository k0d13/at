# A colour previewer without @everyone

`/colour` shows a colour, and has a button to type in your own. It uses @someone by itself, with builders from `@discordjs/builders`. Start in [colour.ts](./src/colour.ts), where one listener answers everything.

[`ateveryone-actions`](../ateveryone-actions) is much the same bot with a class for each part, so compare the two to see what @everyone does for you.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/atsomeone-interactions register   # tell Discord about the commands
pnpm -C examples/atsomeone-interactions start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/colour`.

## Where to look

| Concern                                           | Where             |
| ------------------------------------------------- | ----------------- |
| A client for each request, which Workers needs    | `src/index.ts`    |
| Registering a command without a command line      | `src/register.ts` |
| Suggesting options as someone types               | `isAutocomplete`  |
| Replying later, with `deferReply` and `editReply` | `isCommand`       |
| Opening a modal from a button                     | `isComponent`     |
| Editing the message a modal came from             | `isModal`         |

## Autocomplete only suggests

Someone can send anything as the option, not only what was suggested. So `/colour` looks the name up again before using it.

Further reading: [`@atsomeone/http`](../../packages/atsomeone-http) and [payloads](../../website/content/someone/messages.mdx).
