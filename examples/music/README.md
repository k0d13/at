# A music bot

`/play` accepts a search term or a link to a song, album or playlist in voice channel chat. The bot keeps a player at the bottom of the chat and shows the current track in the channel status. It disconnects when the queue ends or the last listener leaves. The command lives in [play.ts](./src/commands/play.ts).

| Use             | For                                         |
| --------------- | ------------------------------------------- |
| `/play`         | Start playback or add tracks to the queue   |
| `/queue`        | Browse upcoming tracks and remove entries   |
| `/skip`         | Advance to the next track                   |
| `/stop`         | Clear the queue and disconnect              |
| Player controls | Pause, skip, shuffle, loop or stop playback |

Search and playback use the [Audius](https://audius.co) catalogue. The example requires no API key.

## Run from the repository root

See the [shared setup](../README.md#setting-up) for credentials and build commands.

- [FFmpeg](https://ffmpeg.org) with `libopus` converts MP3 audio to Opus for Discord.
- The bot needs **View Channel**, **Connect**, **Speak** and **Send Messages**. **Set Voice Channel Status** is optional for playback.
- Leave **Interactions Endpoint URL** empty for gateway delivery.

```sh
pnpm -C examples/music start
```

The bot registers its commands at startup.

## Source guide

| Feature                        | Implementation                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Search suggestions             | `autocomplete` in [`src/commands/play.ts`](./src/commands/play.ts)                                       |
| Player layout                  | [`src/actions/player.ts`](./src/actions/player.ts)                                                       |
| Player updates and placement   | [`src/widget.ts`](./src/widget.ts), [`src/events/keep-widget-last.ts`](./src/events/keep-widget-last.ts) |
| Playback controls              | [`src/actions/controls.ts`](./src/actions/controls.ts)                                                   |
| Queue pagination and removal   | `QueueList` in [`src/commands/queue-list.ts`](./src/commands/queue-list.ts)                              |
| Playback order                 | [`src/queue.ts`](./src/queue.ts)                                                                         |
| Voice channel chat restriction | [`src/in-voice-chat.ts`](./src/in-voice-chat.ts)                                                         |
| Automatic disconnect           | [`src/events/leave-when-alone.ts`](./src/events/leave-when-alone.ts)                                     |
| Audius integration             | [`src/audius.ts`](./src/audius.ts)                                                                       |

## How the player stays at the bottom

Discord messages have a fixed position. When a new chat message arrives, the bot silently reposts the player and deletes the old copy, at most once every three seconds. Playback changes alone update the existing message.

Related guides · [voice](https://at.js.org/someone/voice), [views](https://at.js.org/everyone/views) and [middleware](https://at.js.org/everyone/middlewares).
