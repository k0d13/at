# A bakery in one message

Earn coins, browse two shelves and send treats to friends. The `Counter` [view](https://at.js.org/everyone/views) in [shop.ts](./src/commands/shop.ts) keeps the whole shop in a single Discord message.

| Use      | For                                               |
| -------- | ------------------------------------------------- |
| `/shop`  | Browse, buy and resell items for about half price |
| `/daily` | Claim 25 coins once a day                         |
| `/bag`   | View your inventory or another user's             |
| `/give`  | Send treats or coins to another user              |

Everyone starts with 50 coins. [items.ts](./src/items.ts) defines the catalogue and prices.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands.

```sh
pnpm -C examples/shop register
pnpm -C examples/shop start
```

Wrangler prints a new tunnel URL on each start. Set it as the **Interactions Endpoint URL** in the developer portal while the bot is running.

## Source guide

| Feature                | Implementation                                                       |
| ---------------------- | -------------------------------------------------------------------- |
| Shop layout            | `Counter.render` in [`src/commands/shop.ts`](./src/commands/shop.ts) |
| Shelf tabs             | `Counter.with`                                                       |
| Item selection         | `PickItem`                                                           |
| Purchases and sales    | `Buy` and `Sell`                                                     |
| Daily claim limit      | [`src/cooldown.ts`](./src/cooldown.ts)                               |
| Balances and inventory | [`src/store.ts`](./src/store.ts) and `schema.sql`                    |

## View state and storage

The buttons carry the selected item in their custom IDs. D1 stores balances and inventory. After a purchase, `Buy` calls `Counter.update` to refresh the message from the database.

## Transactions

`changeBags` applies both sides of a purchase or transfer in one transaction. If any balance or item count would become negative, the entire transaction fails.

## Remote database

The local start script creates the schema automatically. For a new Cloudflare D1 database, run the schema command once from `examples/shop`.

```sh
pnpm exec wrangler d1 execute STORE --remote --file schema.sql
```

Related guides · [views](https://at.js.org/everyone/views), [actions](https://at.js.org/everyone/actions) and [cooldowns](https://at.js.org/everyone/cooldowns).
