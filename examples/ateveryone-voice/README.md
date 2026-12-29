# Play a file in a voice channel

Join a voice channel, use `/play` with an `.ogg` file, and the bot joins to play it. It leaves at the end, or with `/stop`. Until then, it shows as listening to **/play**. Start with [play.ts](./src/play.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. The bot also needs to be able to connect and speak in the voice channel. In the developer portal, **Interactions Endpoint URL** has to be empty, for commands to come over the gateway.

```sh
pnpm -C examples/ateveryone-voice register
pnpm -C examples/ateveryone-voice start
```

The file needs Opus audio. To make one from another, with [FFmpeg](https://ffmpeg.org):

```sh
ffmpeg -i song.mp3 -c:a libopus song.ogg
```

## Where to look

| Concern                             | Where                         |
| ----------------------------------- | ----------------------------- |
| Setting a status                    | `presence`, in `src/index.ts` |
| Knowing which channel someone is in | `cache`, in `src/index.ts`    |
| Joining, and playing the file       | `src/play.ts`                 |
| Finding the connection again        | `src/stop.ts`                 |

## Why `start.ts` is on its own

`register` imports the app to see its commands. If `index.ts` connected too, registering would start the bot.

Further reading: [voice](../../website/content/someone/voice.mdx).
