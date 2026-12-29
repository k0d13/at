# A giveaway that ends by itself

Use `/giveaway`, and people can press **Enter** until it ends. The bot then picks a winner, with nobody asking it to. A task checks every minute for giveaways that are over. Start with [draw.ts](./src/draw.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-giveaways start
```

It tells Discord about its command as it starts. If the application has an Interactions Endpoint URL from another example, clear it in the developer portal, or this one hears of no commands.

Then try `/giveaway` with one minute, and press the button.

## Where to look

| Concern                                  | Where                               |
| ---------------------------------------- | ----------------------------------- |
| Running something on a schedule          | `src/draw.ts`                       |
| A button that knows which giveaway it is | `state`, in `src/enter.ts`          |
| Registering the command                  | `app.register()`, in `src/index.ts` |
| Starting the tasks                       | `app.start()`, in `src/index.ts`    |

## Why it checks every minute

A task has one schedule, the same each time the bot runs, while every giveaway ends at a time of its own. So the end is kept with the giveaway, and the task looks for any that have passed it. A winner can be up to a minute late.

It also means a restart misses nothing, once the giveaways are in a database. Here they are in a `Map`, which a restart empties.

Further reading: [tasks](../../website/content/everyone/tasks.mdx).
