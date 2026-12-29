# Hugs in English and French

A `/hug` command whose name, options, replies and button are all translated with [SayKit](https://saykit.js.org). Discord shows the command in your language, and the bot answers in it too. Start in [hug.ts](./src/hug.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-saykit register   # tell Discord about the commands
pnpm -C examples/ateveryone-saykit start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then use `/hug`, change your Discord to French, and use it again.

## Changing the text

Edit a message in `src/hug.ts`, then extract it:

```sh
pnpm -C examples/ateveryone-saykit extract
```

This adds it to `src/locales/en.json`. Translate what is new in `fr.json`, and register again if it was part of a command.

## Where to look

| Concern                               | Where                           |
| ------------------------------------- | ------------------------------- |
| The languages, and which is current   | `src/i18n.ts`                   |
| Turning it on for the app             | `extensions`, in `src/index.ts` |
| Translating a command and its options | `Hug`, in `src/hug.ts`          |
| Changing the sentence for each choice | `say.select`, in `src/hug.ts`   |
| Mentioning someone from only their id | `HugBack`, in `src/hug.ts`      |
| Where messages are found and kept     | `saykit.config.ts`              |
| Compiling them                        | `tsdown.config.ts`              |

## Why it needs a build

SayKit turns each message into a lookup as the code is compiled. The other examples run their TypeScript as it is, but this one runs `dist/index.mjs`. Wrangler and `register` both build it first, so there is nothing more to do.

Further reading: [`@ateveryone/saykit`](../../packages/ateveryone-saykit).
