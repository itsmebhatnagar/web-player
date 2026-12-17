export type CoverTone =
  | "violet"
  | "magenta"
  | "cyan"
  | "amber"
  | "lime"
  | "blue"
  | "rose"
  | "teal";

export type AudioQuality = "96kbps" | "160kbps" | "320kbps";

export interface StreamSource {
  bitrate: string;
  url: string;
}

export interface Track {
  id: string;
  title: string;
  subtitle?: string;
  artistId: string;
  artistName: string;
  artists?: Array<{ id: string; name: string; imageUrl?: string }>;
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

export interface Album {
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
  tracks: Track[];
}

export interface Artist {
  id: string;
  name: string;
  subtitle?: string;
  followerCount?: number;
  fanCount?: number;
  bio: string;
  imageUrl?: string;
  isVerified?: boolean;
  topTracks: Track[];
  albums: Album[];
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  owner: string;
  imageUrl?: string;
  color: string;
  isUserOwned?: boolean;
  tracks: Track[];
  songCount?: number;
}

export interface Episode {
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

export interface Podcast {
  id: string;
  token: string;
  title: string;
  publisher: string;
  description: string;
  imageUrl?: string;
  episodes: Episode[];
}

export interface HistoryItem {
  id: string;
  playedAt: string;
  track: Track;
}

export interface BrowseCategory {
  id: string;
  title: string;
  imageUrl?: string;
}

export interface HomeFeed {
  featuredAlbum: Album | null;
  featuredPlaylist: Playlist | null;
  newAlbums: Album[];
  topPlaylists: Playlist[];
  trendingSongs: Track[];
  browseCategories: BrowseCategory[];
}

export interface SearchResultsPayload {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  playlists: Playlist[];
  podcasts: Podcast[];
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

export interface LibraryPayload {
  user: UserProfile | null;
  isGuest?: boolean;
  settings: UserSettings;
  playlists: Playlist[];
  likedTracks: Track[];
  likedIds: string[];
  history: HistoryItem[];
  devices: DeviceInfo[];
}

export interface RecommendationSection {
  id: string;
  title: string;
  subtitle: string;
  reason: string;
  tracks: Track[];
}

export interface TasteProfile {
  basis: "personal" | "cold-start";
  plays: number;
  likes: number;
  skips: number;
  completionRate: number;
  topArtists: { name: string; score: number }[];
  topLanguages: { name: string; score: number }[];
  updatedAt: string;
}

export interface RecommendationPayload {
  sections: RecommendationSection[];
  profile: TasteProfile;
  generatedAt: string;
}

export type PlaybackAction = "start" | "complete" | "skip" | "like" | "unlike";

export type ThemeMode = "light" | "dark";
