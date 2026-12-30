# A bakery to buy from, in one message

`/shop` opens a bakery with two shelves. Everyone starts with 50 coins to spend, and can sell things back. The whole shop is one [view](https://at.js.org/everyone/views), in [shop.ts](./src/shop.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-shop register   # tell Discord about the command
pnpm -C examples/ateveryone-shop start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/shop`.

## Where to look

| Concern                             | Where                                           |
| ----------------------------------- | ----------------------------------------------- |
| What the shop looks like            | `render`, on `Counter`                          |
| Tabs that only change what it shows | `Counter.with`, in `render`                     |
| A menu that changes what it shows   | `PickItem`                                      |
| Buttons that do something           | `Buy` and `Sell`                                |
| Keeping coins and what people have  | `src/store.ts`, and `STORE` in `wrangler.jsonc` |

## What is kept where

The shelf and item being looked at are only in the message, in the custom ids of its buttons. The tabs change those by themselves, with no code to run.

Coins have to last, so they are in the store. `Buy` changes them, then calls `Counter.update`, which renders the shop again with what is left.

## Before you sell anything real

Workers KV is easy to try, but it cannot take coins and give an item in one step, so two presses at the same moment could count as one. Use a database with transactions, such as D1, if that matters.

Further reading: [views](https://at.js.org/everyone/views) and [actions](https://at.js.org/everyone/actions).
