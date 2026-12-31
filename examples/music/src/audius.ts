const api = 'https://api.audius.co/v1';

export interface Track {
  id: string;
  title: string;
  permalink: string;
  /** Track duration in seconds. */
  duration: number;
  artwork: { '480x480'?: string } | null;
  user: { name: string };
  is_streamable: boolean;
  is_stream_gated: boolean;
}

interface Playlist {
  id: string;
  playlist_name: string;
  user: { name: string };
}

async function get<Data>(
  path: string,
  query: Record<string, string> = {},
  signal = AbortSignal.timeout(10_000),
) {
  const response = await fetch(
    `${api}${path}?${new URLSearchParams({ ...query, app_name: 'music-bot' })}`,
    { signal },
  );
  if (response.status === 404 || response.status === 400) return undefined;
  if (!response.ok) throw new Error(`Audius returned HTTP ${response.status} for ${path}`);

  const { data } = (await response.json()) as { data: Data };
  return data;
}

// Exclude tracks that require a purchase
function isFree(track: Track) {
  return track.is_streamable && !track.is_stream_gated;
}

async function getTracks(path: string, query?: Record<string, string>, signal?: AbortSignal) {
  const tracks = (await get<Track[]>(path, query, signal)) ?? [];
  return tracks.filter(isFree);
}

export async function searchTracks(query: string, signal?: AbortSignal) {
  return getTracks('/tracks/search', { query, limit: '25' }, signal);
}

export async function getTrending(signal?: AbortSignal) {
  return getTracks('/tracks/trending', { limit: '25' }, signal);
}

/** Resolves an autocomplete selection, Audius link or search query. */
export async function find(text: string) {
  if (text.startsWith('track:')) {
    const track = await get<Track>(`/tracks/${encodeURIComponent(text.slice('track:'.length))}`);
    return track && { ...track, tracks: [track] };
  }

  if (text.startsWith('https://')) {
    const found = await get<Track | Playlist[]>('/resolve', { url: text });
    if (Array.isArray(found)) {
      const [playlist] = found;
      const tracks = playlist && (await getTracks(`/playlists/${playlist.id}/tracks`));
      return playlist && tracks && { ...playlist, title: playlist.playlist_name, tracks };
    }

    // Artist links resolve to a user instead of a playable track
    return found?.title ? { ...found, tracks: [found].filter(isFree) } : undefined;
  }

  const [track] = await searchTracks(text);
  return track && { ...track, tracks: [track] };
}

/** Fetches the track's MP3 stream. */
export async function* download(track: Track) {
  // Only limit the wait for a response. The stream itself stays open while the song plays
  const controller = new AbortController();
  const limit = AbortSignal.timeout(10_000);
  const abort = () => controller.abort(limit.reason);
  limit.addEventListener('abort', abort);
  const response = await fetch(`${api}/tracks/${track.id}/stream?app_name=music-bot`, {
    signal: controller.signal,
  }).finally(() => limit.removeEventListener('abort', abort));
  if (!response.ok)
    throw new Error(`Could not stream "${track.title}" from Audius (HTTP ${response.status})`);
  yield* response.body!;
}
