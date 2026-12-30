# One bot, on every host

The same small bot, set up for each host, to compare them. All of the bot is in [bot](./bot), and each other folder is what one host needs: `app.ts` puts the bot together, and the rest calls it.

| In the bot                      | What it shows                                      |
| ------------------------------- | -------------------------------------------------- |
| `/remind` and its Cancel button | Commands, buttons, and a task at a time of its own |
| `DailyQuestion`                 | A task on a schedule                               |
| `Installed`                     | An event that comes over HTTP                      |
| `Welcome`                       | An event that only comes over the gateway          |

## The hosts

| Folder                                     | Commands come by | `Installed` | `Welcome` | What runs tasks           | They are      | Kept in        |
| ------------------------------------------ | ---------------- | ----------- | --------- | ------------------------- | ------------- | -------------- |
| [node-gateway](./node-gateway)             | Gateway          | No          | Yes       | `app.connect()`           | On time       | SQLite         |
| [node-http](./node-http)                   | HTTP             | Yes         | No        | `app.connect()`           | On time       | SQLite         |
| [bun](./bun)                               | HTTP             | Yes         | No        | `app.connect()`           | On time       | SQLite         |
| [deno](./deno)                             | HTTP             | Yes         | No        | `app.connect()`           | On time       | SQLite         |
| [vercel](./vercel)                         | HTTP             | Yes         | No        | `app.tick()`              | A minute late | Postgres       |
| [netlify](./netlify)                       | HTTP             | Yes         | No        | `app.tick()`              | A minute late | Postgres       |
| [lambda](./lambda)                         | HTTP             | Yes         | No        | `app.tick()`              | A minute late | Postgres       |
| [cloudflare-cron](./cloudflare-cron)       | HTTP             | Yes         | No        | `app.tick()`              | A minute late | D1             |
| [cloudflare-alarm](./cloudflare-alarm)     | HTTP             | Yes         | No        | `app.tick()`, on an alarm | On time       | Durable Object |
| [cloudflare-gateway](./cloudflare-gateway) | Gateway          | No          | Yes       | `app.connect()`           | On time       | Durable Object |
| [relay](./relay)                           | HTTP             | Yes         | Yes       | `app.tick()`              | A minute late | D1             |

"A minute late" is the longest a task can wait, as the host checks for them every minute.

`relay` is two programs. `index.ts` stays connected to the gateway, on anything that is always on, and `worker.ts` is the bot.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, and add these to `examples/.env`:

| Variable       | For                                              |
| -------------- | ------------------------------------------------ |
| `CHANNEL_ID`   | Where to ask the daily question                  |
| `RELAY_SECRET` | `relay`, anything long and random                |
| `BOT_URL`      | `relay`, the address that `relay-worker` prints  |
| `DATABASE_URL` | `vercel`, `netlify` and `lambda`, a Postgres one |
| `CRON_SECRET`  | `vercel`, anything long and random               |

Tell Discord about `/remind`, which is the same for all of them. Then start one by the name of its folder:

```sh
pnpm -C examples/ateveryone-hosting register
pnpm -C examples/ateveryone-hosting node-gateway
```

- For `relay`, start `relay-worker` first.
- For those over HTTP, give the address to Discord as the Interactions Endpoint URL. Node, Bun and Deno need a tunnel of your own to get one.
- `vercel`, `netlify` and `lambda` have no script, as they have to be deployed.

Cloudflare does not run anything on a schedule on your machine. Open `/cdn-cgi/local/scheduled` to do what it would every minute. `cloudflare-gateway` only starts once you do.
