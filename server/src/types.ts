export type AudioQuality = "96kbps" | "160kbps" | "320kbps";

export interface StreamSource {
  bitrate: string;
  url: string;
}

export interface ApiTrack {
  id: string;
  title: string;
  subtitle?: string;
  artistId: string;
  artistName: string;
  artists: Array<{ id: string; name: string; imageUrl?: string }>;
  albumId: string;
  albumTitle: string;
  duration: number;
  imageUrl?: string;
  explicit?: boolean;
  hasLyrics?: boolean;
  lyricsSnippet?: string;
  year?: number;
  language?: string;
  playCount?: number;
  encryptedMediaUrl?: string;
  streamUrl?: string;
  streamUrls?: StreamSource[];
  previewUrl?: string;
  type?: "song" | "episode";
}

export interface ApiAlbum {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  artistId: string;
  artistName: string;
  year?: number;
  imageUrl?: string;
  language?: string;
  songCount?: number;
  tracks: ApiTrack[];
}

export interface ApiArtist {
  id: string;
  name: string;
  subtitle?: string;
  followerCount?: number;
  fanCount?: number;
  bio: string;
  imageUrl?: string;
  isVerified?: boolean;
  topTracks: ApiTrack[];
  albums: ApiAlbum[];
}

export interface ApiPlaylist {
  id: string;
  title: string;
  description: string;
  owner: string;
  imageUrl?: string;
  color: string;
  isUserOwned?: boolean;
  tracks: ApiTrack[];
  songCount?: number;
}

export interface ApiEpisode {
  id: string;
  title: string;
  description: string;
  duration: number;
  date: string;
  podcastId: string;
  podcastTitle?: string;
  imageUrl?: string;
  streamUrl?: string;
  encryptedMediaUrl?: string;
}

export interface ApiPodcast {
  id: string;
  token: string;
  title: string;
  publisher: string;
  description: string;
  imageUrl?: string;
  episodes: ApiEpisode[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  plan: string;
  signedIn: boolean;
}

export interface UserSettings {
  audioQuality: AudioQuality;
  crossfadeSeconds: number;
  normalizeVolume: boolean;
  privateSession: boolean;
  language: string;
}

export interface DeviceInfo {
  id: string;
  name: string;
  kind: "Computer" | "Speaker" | "Phone";
  active: boolean;
}

export interface HistoryRecord {
  id: string;
  playedAt: string;
  track: ApiTrack;
}
