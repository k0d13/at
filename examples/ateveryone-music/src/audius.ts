const api = 'https://api.audius.co/v1';

export interface Track {
  id: string;
  title: string;
  permalink: string;
  /** In seconds. */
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

async function get<Data>(path: string, query: Record<string, string> = {}) {
  const response = await fetch(
    `${api}${path}?${new URLSearchParams({ ...query, app_name: 'music-bot' })}`,
  );
  if (response.status === 404 || response.status === 400) return undefined;
  if (!response.ok) throw new Error(`Audius answered ${path} with ${response.status}`);

  const { data } = (await response.json()) as { data: Data };
  return data;
}

// Some are only for people who paid the artist
function isFree(track: Track) {
  return track.is_streamable && !track.is_stream_gated;
}

async function getTracks(path: string, query?: Record<string, string>) {
  const tracks = (await get<Track[]>(path, query)) ?? [];
  return tracks.filter(isFree);
}

export async function searchTracks(query: string) {
  return getTracks('/tracks/search', { query, limit: '25' });
}

export async function getTrending() {
  return getTracks('/tracks/trending', { limit: '25' });
}

/** What someone asked for: a suggestion they picked, a link, or only words. */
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

    // A link to an artist gives them instead
    return found?.title ? { ...found, tracks: [found].filter(isFree) } : undefined;
  }

  const [track] = await searchTracks(text);
  return track && { ...track, tracks: [track] };
}

/** The song itself, as an MP3. */
export async function* download(track: Track) {
  const response = await fetch(`${api}/tracks/${track.id}/stream?app_name=music-bot`);
  if (!response.ok) throw new Error(`Audius could not play ${track.title}`);
  yield* response.body!;
}
