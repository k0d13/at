# A music bot

Join a voice channel, open its chat, and use `/play` with a search or a link to a song, album or playlist. A small player stays at the bottom of that chat while there is music, and the song is the channel's status too. The bot leaves after the last song, or once nobody is listening. Start with [play.ts](./src/play.ts).

| Use        | For                                                |
| ---------- | -------------------------------------------------- |
| `/play`    | Playing a song, or adding to the queue             |
| `/queue`   | Seeing what is next, and taking songs out          |
| `/skip`    | Going to the next song                             |
| `/stop`    | Clearing the queue and leaving                     |
| The player | Pausing, skipping, shuffling, looping and stopping |

The music is from [Audius](https://audius.co), where artists upload it themselves. Its API is open and needs no key, but it does not have everything that is on Spotify.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. You also need:

- [FFmpeg](https://ffmpeg.org) installed, with `libopus`, which most builds have. It turns the MP3s into what Discord takes.
- The bot to be able to view, connect, speak and send messages in the voice channel, and to **Set Voice Channel Status**. Without the last, it still plays.
- **Interactions Endpoint URL** to be empty in the developer portal, for commands to come over the gateway.

```sh
pnpm -C examples/ateveryone-music start
```

It tells Discord about its commands as it starts.

## Where to look

| Concern                                       | Where                                              |
| --------------------------------------------- | -------------------------------------------------- |
| Searching as someone types                    | `autocomplete`, in `src/play.ts`                   |
| Laying out the player                         | `src/player.ts`                                    |
| Keeping it up to date, and last               | `src/widget.ts`, told by `src/keep-widget-last.ts` |
| The buttons on it                             | `src/controls.ts`                                  |
| A list with pages, and a menu to take one out | `QueueList`, in `src/queue-list.ts`                |
| Playing one song after another                | `src/queue.ts`                                     |
| Only working in the chat of the voice channel | `src/in-voice-chat.ts`                             |
| Leaving once nobody is listening              | `src/leave-when-alone.ts`                          |
| Getting music from somewhere else             | `src/audius.ts`                                    |

## How the player stays at the bottom

A message cannot be moved, so the bot sends it again below any new ones and deletes the old. It does that at most once every 3 seconds, however busy the chat is, and without notifying anyone. When only the music changes, it edits the message it has.

The player is a [view](https://at.js.org/everyone/views) that nobody has to press anything to change. What it shows is in `Queue`, which says `change`, such as when a song ends, and the widget then updates the message. The list from `/queue` is a view too, with the page each person is on kept in its buttons.

## Why nothing is exported

A worker exports its app for Cloudflare to run. This bot runs itself, so `index.ts` makes the app and starts it. That is also why it calls `app.register()`: `ateveryone deploy` has to import an app, and importing this one would start the bot.

Further reading: [voice](https://at.js.org/someone/voice), [views](https://at.js.org/everyone/views) and [middlewares](https://at.js.org/everyone/middlewares).
