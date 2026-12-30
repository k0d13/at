# One bot across multiple hosts

Each host runs the same [commands, events and tasks](./bot). The host folders show how request handling, gateway connections and storage vary by platform.

| In the bot                        | What it shows                              |
| --------------------------------- | ------------------------------------------ |
| `/remind` and **Cancel reminder** | A one-time task with a cancellation button |
| `DailyQuestion`                   | A recurring post at 09:00 UTC              |
| `Installed`                       | An app installation webhook                |
| `Welcome`                         | A member join event from the gateway       |

## Host comparison

| Folder                                     | Commands | `Installed` | `Welcome` | Scheduler                 | Timing              | Storage        |
| ------------------------------------------ | -------- | ----------- | --------- | ------------------------- | ------------------- | -------------- |
| [node-gateway](./node-gateway)             | Gateway  | No          | Yes       | `app.connect()`           | At due time         | SQLite         |
| [node-http](./node-http)                   | HTTP     | Yes         | No        | `app.connect()`           | At due time         | SQLite         |
| [bun](./bun)                               | HTTP     | Yes         | No        | `app.connect()`           | At due time         | SQLite         |
| [deno](./deno)                             | HTTP     | Yes         | No        | `app.connect()`           | At due time         | SQLite         |
| [vercel](./vercel)                         | HTTP     | Yes         | No        | `app.tick()`              | Up to 1 minute late | Postgres       |
| [netlify](./netlify)                       | HTTP     | Yes         | No        | `app.tick()`              | Up to 1 minute late | Postgres       |
| [lambda](./lambda)                         | HTTP     | Yes         | No        | `app.tick()`              | Up to 1 minute late | Postgres       |
| [cloudflare-cron](./cloudflare-cron)       | HTTP     | Yes         | No        | `app.tick()`              | Up to 1 minute late | D1             |
| [cloudflare-alarm](./cloudflare-alarm)     | HTTP     | Yes         | No        | `app.tick()`, on an alarm | At due time         | Durable Object |
| [cloudflare-gateway](./cloudflare-gateway) | Gateway  | No          | Yes       | `app.connect()`           | At due time         | Durable Object |
| [relay](./relay)                           | HTTP     | Yes         | Yes       | `app.tick()`              | Up to 1 minute late | D1             |

Minute-based timers check for due work once per minute. A task can wait until the next tick. Long-running processes and Durable Object alarms schedule work for its due time.

The relay uses two processes. `relay/index.ts` maintains the gateway connection and forwards events to the Worker in `relay/worker.ts`.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands. Additional settings in `examples/.env` depend on the host.

| Variable       | For                                                     |
| -------------- | ------------------------------------------------------- |
| `CHANNEL_ID`   | Destination for the daily question                      |
| `RELAY_SECRET` | Long random secret shared by the relay and Worker       |
| `BOT_URL`      | Public URL printed by `relay-worker`                    |
| `DATABASE_URL` | PostgreSQL connection URL for Vercel, Netlify or Lambda |
| `CRON_SECRET`  | Long random secret for Vercel Cron                      |

The `register` script registers `/remind` for every host. Local scripts use the host folder name, as in this Node gateway configuration.

```sh
pnpm -C examples/ateveryone-hosting register
pnpm -C examples/ateveryone-hosting node-gateway
```

- **Gateway** — leave **Interactions Endpoint URL** empty. The `Welcome` listener requires **Server Members Intent** in the developer portal.
- **HTTP** — set **Interactions Endpoint URL** to the public URL. Local Node, Bun and Deno servers need a tunnel. For `Installed`, subscribe to the app authorisation event under **Webhooks**.
- **Relay** — start `relay-worker` before `relay` so the forwarding process has a destination URL.
- **Vercel, Netlify and Lambda** — deploy the host folder directly. These targets have no local start script.

Cloudflare's local runtime simulates a cron trigger at `/cdn-cgi/local/scheduled`. The `cloudflare-gateway` example starts on its first trigger.
