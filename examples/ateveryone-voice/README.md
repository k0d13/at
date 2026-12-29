# Play a file in a voice channel

Join a voice channel, use `/play` with an `.ogg` file, and the bot joins to play it. It leaves at the end, or with `/stop`. Until then, it shows as listening to **/play**. Start with [play.ts](./src/play.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot also needs to be able to connect and speak in the voice channel. In the developer portal, **Interactions Endpoint URL** has to be empty, for commands to come over the gateway.

```sh
pnpm -C examples/ateveryone-voice start
```

It tells Discord about its commands as it starts. The file needs Opus audio. To make one from another, with [FFmpeg](https://ffmpeg.org):

```sh
ffmpeg -i song.mp3 -c:a libopus song.ogg
```

## Where to look

| Concern                             | Where                               |
| ----------------------------------- | ----------------------------------- |
| Setting a status                    | `presence`, in `src/index.ts`       |
| Knowing which channel someone is in | `cache`, in `src/index.ts`          |
| Joining, and playing the file       | `src/play.ts`                       |
| Finding the connection again        | `src/stop.ts`                       |
| Registering the commands            | `app.register()`, in `src/index.ts` |

## Why nothing is exported

A worker exports its app for Cloudflare to run. This bot runs itself, so `index.ts` makes the app and starts it. That is also why it calls `app.register()`: `ateveryone deploy` has to import an app, and importing this one would start the bot.

Further reading: [voice](../../website/content/someone/voice.mdx).
