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

/** Active queues keyed by server ID. */
export const queues = new Map<string, Queue>();

/** One queue entry. The same track can appear more than once. */
export interface Song {
  id: number;
  track: Track;
  addedBy: User;
}

/** Plays songs in order and emits `change` when the player display needs updating. */
export class Queue extends EventEmitter<{ change: [] }> {
  /** Voice channel shared by the player and its controls. */
  readonly channel: GuildVoicedChannel;
  /** The first entry is the current track. */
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
      // A track that failed before playback would otherwise loop indefinitely
      const isBroken = 'resource' in last && last.resource.playbackDuration === 0;

      // Skipping during a loop moves the song to the end, even before playback starts
      if (song && this.loop !== 'off' && (this.#isSkipping || !isBroken)) {
        if (this.loop === 'song' && !this.#isSkipping) this.songs.unshift(song);
        else this.songs.push(song);
      }

      this.#isSkipping = false;
      void this.#play();
    });

    // Clean up when the queue ends or the bot disconnects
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

  /** Relative end time displayed by Discord, or the paused status. */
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

  /** Removes a queued song before playback starts. */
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

    // Clear the channel status before leaving while the bot can still edit it
    await this.#setStatus(null);
    // The queue or connection may have changed during the status update
    const isGone = this.#connection.state.status === VoiceConnectionStatus.Destroyed;
    if (!this.songs.length && !isGone) this.#connection.destroy();
  }

  async #setStatus(status: string | null) {
    // Stage channels have no status. Missing permissions shouldn't interrupt playback
    if (this.channel instanceof GuildVoiceChannel)
      await this.channel.setStatus(status).catch(console.error);
  }
}
