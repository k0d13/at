import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  type VoiceConnection,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import { GuildVoiceChannel, type GuildVoicedChannel, type User } from 'atsomeone';
import { download, type Track } from './audius.ts';

/** What each server is listening to, by its id. */
export const queues = new Map<string, Queue>();

/** A song in a queue, which can be in there twice. */
export interface Song {
  id: number;
  track: Track;
  addedBy: User;
}

/** Plays songs one after another. Says `change` when there is something new to show. */
export class Queue extends EventEmitter<{ change: [] }> {
  /** Where it plays, and where the widget is. */
  readonly channel: GuildVoicedChannel;
  /** The first is playing. */
  songs: Song[] = [];
  loop: 'off' | 'song' | 'queue' = 'off';

  readonly #player = createAudioPlayer();
  readonly #connection: VoiceConnection;
  #added = 0;
  #isSkipping = false;

  constructor(channel: GuildVoicedChannel, connection: VoiceConnection) {
    super();
    this.channel = channel;
    this.#connection = connection;
    queues.set(channel.guildId!, this);
    connection.subscribe(this.#player);

    this.#player.on('error', console.error);
    this.#player.on(AudioPlayerStatus.Idle, (last) => {
      const song = this.songs.shift();
      // One that never made a sound is broken, and would loop as fast as it can
      const isBroken = 'resource' in last && last.resource.playbackDuration === 0;

      // Skipping while looping moves a song to the end, even one that had yet to start
      if (song && this.loop !== 'off' && (this.#isSkipping || !isBroken)) {
        if (this.loop === 'song' && !this.#isSkipping) this.songs.unshift(song);
        else this.songs.push(song);
      }

      this.#isSkipping = false;
      void this.#play();
    });

    // After the last song, or someone disconnecting the bot
    connection.on(VoiceConnectionStatus.Destroyed, () => {
      queues.delete(channel.guildId!);
      this.songs = [];
      this.#player.removeAllListeners(AudioPlayerStatus.Idle);
      this.#player.stop(true);
      this.emit('change');
    });
  }

  get isPaused() {
    return this.#player.state.status === AudioPlayerStatus.Paused;
  }

  /** When the song ends, as text that Discord counts down by itself. */
  get countdown() {
    if (this.isPaused) return 'Paused';

    const { state } = this.#player;
    const played = 'resource' in state ? state.resource.playbackDuration : 0;
    const left = (this.songs[0]?.track.duration ?? 0) * 1000 - played;
    return `Ends <t:${Math.floor((Date.now() + left) / 1000)}:R>`;
  }

  add(tracks: readonly Track[], addedBy: User) {
    const isIdle = !this.songs.length;
    for (const track of tracks) this.songs.push({ id: ++this.#added, track, addedBy });

    if (isIdle) void this.#play();
    else this.emit('change');
  }

  /** Take out a song that is not playing yet. */
  remove(id: number) {
    this.songs = this.songs.filter((song, index) => index === 0 || song.id !== id);
    this.emit('change');
  }

  togglePause() {
    if (this.isPaused) this.#player.unpause();
    else this.#player.pause();
    this.emit('change');
  }

  toggleLoop() {
    this.loop = this.loop === 'off' ? 'song' : this.loop === 'song' ? 'queue' : 'off';
    this.emit('change');
  }

  shuffle() {
    const [playing, ...next] = this.songs;
    if (!playing) return;

    for (let last = next.length - 1; last > 0; last--) {
      const pick = Math.floor(Math.random() * (last + 1));
      [next[last], next[pick]] = [next[pick]!, next[last]!];
    }

    this.songs = [playing, ...next];
    this.emit('change');
  }

  skip() {
    this.#isSkipping = true;
    this.#player.stop(true);
  }

  stop() {
    this.songs = [];
    this.#player.stop(true);
  }

  async #play() {
    const [song] = this.songs;
    if (song) {
      this.#player.play(createAudioResource(Readable.from(download(song.track))));
      this.emit('change');
      await this.#setStatus(`${song.track.title} by ${song.track.user.name}`);
      return;
    }

    // Before leaving, as the bot can only change it from inside
    await this.#setStatus(null);
    // Someone can add a song in the meantime, or disconnect the bot
    const isGone = this.#connection.state.status === VoiceConnectionStatus.Destroyed;
    if (!this.songs.length && !isGone) this.#connection.destroy();
  }

  async #setStatus(status: string | null) {
    // Stages have none. The music goes on without permission to set it
    if (this.channel instanceof GuildVoiceChannel)
      await this.channel.setStatus(status).catch(console.error);
  }
}
