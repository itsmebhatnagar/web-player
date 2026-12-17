import type {
  Album,
  Artist,
  AudioQuality,
  DeviceInfo,
  HistoryItem,
  HomeFeed,
  LibraryPayload,
  PlaybackAction,
  Playlist,
  Podcast,
  Episode,
  RecommendationPayload,
  SearchResultsPayload,
  Track,
  UserProfile,
  UserSettings,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getHome: (language?: string) =>
    request<HomeFeed>(
      language ? `/home?language=${encodeURIComponent(language)}` : "/home",
    ),

  search: (q: string, limit = 15) =>
    request<SearchResultsPayload>(
      `/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    ),

  getSong: (id: string, quality?: AudioQuality) =>
    request<Track>(
      `/songs/${encodeURIComponent(id)}${quality ? `?quality=${quality}` : ""}`,
    ),

  getSongStream: (id: string, quality?: AudioQuality) =>
    request<{ id: string; streamUrl?: string; streamUrls: Array<{ bitrate: string; url: string }> }>(
      `/songs/${encodeURIComponent(id)}/stream${quality ? `?quality=${quality}` : ""}`,
    ),

  getSongLyrics: (id: string) =>
    request<{ lines: string[]; copyright?: string; snippet?: string }>(
      `/songs/${encodeURIComponent(id)}/lyrics`,
    ),

  getAlbum: (id: string) => request<Album>(`/albums/${encodeURIComponent(id)}`),

  getArtist: (id: string) => request<Artist>(`/artists/${encodeURIComponent(id)}`),

  getPlaylist: (id: string) => request<Playlist>(`/playlists/${encodeURIComponent(id)}`),

  getRadio: (id: string) =>
    request<{ title: string; imageUrl?: string; tracks: Track[] }>(
      `/radio/${encodeURIComponent(id)}`,
    ),

  getPodcasts: () =>
    request<{ shows: Podcast[]; latestEpisodes: Episode[] }>("/podcasts"),

  getPodcast: (id: string) => request<Podcast>(`/podcasts/${encodeURIComponent(id)}`),

  getLibrary: () => request<LibraryPayload>("/library"),

  createPlaylist: (payload: { title: string; description?: string; tracks?: Track[] }) =>
    request<Playlist>("/playlists", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updatePlaylist: (id: string, payload: { title?: string; description?: string }) =>
    request<Playlist>(`/playlists/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deletePlaylist: (id: string) =>
    request<{ ok: boolean }>(`/playlists/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  addTrackToPlaylist: (playlistId: string, track: Track) =>
    request<Playlist>(`/playlists/${encodeURIComponent(playlistId)}/tracks`, {
      method: "POST",
      body: JSON.stringify({ track }),
    }),

  removeTrackFromPlaylist: (playlistId: string, trackId: string) =>
    request<Playlist>(
      `/playlists/${encodeURIComponent(playlistId)}/tracks/${encodeURIComponent(trackId)}`,
      { method: "DELETE" },
    ),

  toggleLike: (track: Track) =>
    request<{ liked: boolean; likedTracks: Track[]; likedIds: string[] }>("/liked", {
      method: "POST",
      body: JSON.stringify({ track }),
    }),

  recordHistory: (track: Track) =>
    request<{ history: HistoryItem[] }>("/history", {
      method: "POST",
      body: JSON.stringify({ track }),
    }),

  clearHistory: () =>
    request<{ history: HistoryItem[] }>("/history", { method: "DELETE" }),

  updateSettings: (patch: Partial<UserSettings>) =>
    request<{ settings: UserSettings }>("/settings", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),

  login: (payload: { email: string; password: string; name?: string }) =>
    request<{ user: UserProfile }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ user: null }>("/auth/logout", { method: "POST" }),

  setActiveDevice: (id: string) =>
    request<{ devices: DeviceInfo[] }>("/devices/active", {
      method: "POST",
      body: JSON.stringify({ id }),
    }),

  addDevice: (payload: { name: string; kind: DeviceInfo["kind"] }) =>
    request<{ devices: DeviceInfo[] }>("/devices", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  register: (payload: { email: string; password: string; name?: string }) =>
    request<{ user: UserProfile }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getRecommendations: (refresh = false) =>
    request<RecommendationPayload>(`/recommendations${refresh ? "?refresh=1" : ""}`),

  recordEvent: (
    action: PlaybackAction,
    track: Track,
    position?: number,
  ) =>
    request<{ recorded: boolean }>("/events", {
      method: "POST",
      body: JSON.stringify({ action, track, position }),
    }),
};
