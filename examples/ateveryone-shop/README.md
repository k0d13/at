# A bakery to buy from

A shop that fits in one message, with coins to earn and friends to treat. The shop is a [view](https://at.js.org/everyone/views), so start with `Counter` in [shop.ts](./src/shop.ts).

| Use      | For                                                             |
| -------- | --------------------------------------------------------------- |
| `/shop`  | Buying from two shelves, and selling things back for about half |
| `/daily` | 25 coins, once a day                                            |
| `/bag`   | Seeing what you or someone else has                             |
| `/give`  | Giving someone a treat, or some coins                           |

Everyone starts with 50 coins. What the bakery sells is in [items.ts](./src/items.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-shop register   # tell Discord about the commands
pnpm -C examples/ateveryone-shop start      # makes a database on your machine, and prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

## Where to look

| Concern                                     | Where                                   |
| ------------------------------------------- | --------------------------------------- |
| What the shop looks like                    | `render`, on `Counter` in `src/shop.ts` |
| Tabs that only change what it shows         | `Counter.with`, in `render`             |
| A menu that changes what it shows           | `PickItem`                              |
| Buttons that do something                   | `Buy` and `Sell`                        |
| Only being able to use something once a day | `src/cooldown.ts`                       |
| Keeping coins and what people have          | `src/store.ts` and `schema.sql`         |

## What is kept where

The item being looked at is only in the message, in the custom ids of its buttons.

Coins have to last, so they are in a D1 database. `Buy` changes them, then calls `Counter.update`, which renders the shop again with what is left.

## Buying in one transaction

Buying takes coins and gives an item, and `/give` takes from one person and gives to another. `changeBags` makes all of those changes in one transaction. If anyone would end up with less than zero, none of them happen.

## Deploying it

The database on Cloudflare starts without tables, so make them once after you deploy, from this folder:

```sh
pnpm exec wrangler d1 execute STORE --remote --file schema.sql
```

Further reading: [views](https://at.js.org/everyone/views), [actions](https://at.js.org/everyone/actions) and [cooldowns](https://at.js.org/everyone/cooldowns).
