import { Song, setFetchConfig, type Image, type Models } from "@saavn-labs/sdk";
import type { ApiAlbum, ApiArtist, ApiPlaylist, ApiTrack, AudioQuality, StreamSource } from "../types.js";

const DEFAULT_USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
];

let initialized = false;

export function initSaavnSdk() {
  if (initialized) return;
  setFetchConfig({
    baseUrl: "https://www.jiosaavn.com",
    userAgents: DEFAULT_USER_AGENTS,
    defaultHeaders: {
      Accept: "application/json, text/plain, */*",
    },
  });
  initialized = true;
}

export function decodeHtml(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/<br\s*\/?>/gi, "\n");
}

export function pickBestImage(images?: Image[] | string | null): string | undefined {
  if (!images) return undefined;
  if (typeof images === "string") {
    return images
      .replace("http://", "https://")
      .replace(/-50x50\.(jpg|jpeg|png)$/i, "-500x500.$1")
      .replace(/-150x150\.(jpg|jpeg|png)$/i, "-500x500.$1")
      .replace(/_50x50\.(jpg|jpeg|png)$/i, "_500x500.$1")
      .replace(/_150x150\.(jpg|jpeg|png)$/i, "_500x500.$1");
  }
  const byRes = (res: string) => images.find((img) => img.resolution === res)?.url;
  const url = byRes("500x500") ?? byRes("150x150") ?? byRes("50x50") ?? images[images.length - 1]?.url;
  return url?.replace("http://", "https://");
}

export function extractTokenFromUrl(permaUrl?: string): string {
  if (!permaUrl) return "";
  const clean = permaUrl.split("?")[0].replace(/\/+$/, "");
  const parts = clean.split("/");
  return parts[parts.length - 1] ?? "";
}

export async function resolveStreamUrls(
  encryptedUrl?: string,
  preferredQuality: AudioQuality = "320kbps",
): Promise<{ streamUrl?: string; streamUrls: StreamSource[] }> {
  if (!encryptedUrl) return { streamUrls: [] };
  try {
    const urls = await Song.experimental.fetchStreamUrls(encryptedUrl, "node", true);
    const normalized = urls.map((u) => ({
      bitrate: u.bitrate,
      url: u.url.replace("http://", "https://"),
    }));
    const exact = normalized.find((u) => u.bitrate === preferredQuality);
    const fallback320 = normalized.find((u) => u.bitrate === "320kbps");
    const fallback160 = normalized.find((u) => u.bitrate === "160kbps");
    const chosen = exact ?? fallback320 ?? fallback160 ?? normalized[normalized.length - 1];
    return {
      streamUrl: chosen?.url,
      streamUrls: normalized,
    };
  } catch {
    return { streamUrls: [] };
  }
}

export async function mapSong(song: Models.Song, includeStreams = true): Promise<ApiTrack> {
  const primaryArtists = song.artists?.primary ?? [];
  const allArtists = primaryArtists.length ? primaryArtists : (song.artists?.all ?? []);
  const dedupedArtists = Array.from(
    new Map(
      allArtists.map((a) => [
        a.id,
        {
          id: a.id,
          name: decodeHtml(a.name),
          imageUrl: pickBestImage(a.images),
        },
      ]),
    ).values(),
  );

  const primary = dedupedArtists[0];
  const streams = includeStreams
    ? await resolveStreamUrls(song.media?.encryptedUrl)
    : { streamUrl: undefined, streamUrls: [] };

  return {
    id: song.id,
    title: decodeHtml(song.title),
    subtitle: decodeHtml(song.subtitle),
    artistId: primary?.id ?? "",
    artistName: dedupedArtists.map((a) => a.name).join(", ") || decodeHtml(song.subtitle) || "Unknown Artist",
    artists: dedupedArtists,
    albumId: song.album?.id ?? "",
    albumTitle: decodeHtml(song.album?.title) || decodeHtml(song.title),
    duration: Number(song.duration) || 0,
    imageUrl: pickBestImage(song.images),
    explicit: Boolean(song.flags?.isExplicit),
    hasLyrics: Boolean(song.flags?.hasLyrics),
    lyricsSnippet: decodeHtml(song.lyrics?.snippet),
    year: song.year,
    language: song.language,
    playCount: song.stats?.playCount,
    encryptedMediaUrl: song.media?.encryptedUrl,
    streamUrl: streams.streamUrl ?? song.media?.previewUrl?.replace("http://", "https://"),
    streamUrls: streams.streamUrls,
    previewUrl: song.media?.previewUrl?.replace("http://", "https://"),
    type: "song",
  };
}

export async function mapAlbum(album: Models.Album, includeTrackStreams = true): Promise<ApiAlbum> {
  const primary = album.artists?.primary?.[0] ?? album.artists?.all?.[0];
  const tracks = album.songs
    ? await Promise.all(album.songs.map((s) => mapSong(s, includeTrackStreams)))
    : [];

  const artistNames =
    album.artists?.primary?.map((a) => decodeHtml(a.name)).filter(Boolean).join(", ") ||
    decodeHtml(primary?.name) ||
    decodeHtml(album.subtitle) ||
    "Various Artists";

  return {
    id: album.id,
    title: decodeHtml(album.title),
    subtitle: decodeHtml(album.subtitle),
    description: decodeHtml(album.description),
    artistId: primary?.id ?? tracks[0]?.artistId ?? "",
    artistName: artistNames,
    year: album.year,
    imageUrl: pickBestImage(album.images),
    language: album.language,
    songCount: album.stats?.songCount ?? tracks.length,
    tracks,
  };
}

export async function mapPlaylist(
  playlist: Models.Playlist,
  includeTrackStreams = true,
  color = "#a855f7",
): Promise<ApiPlaylist> {
  const tracks = playlist.songs
    ? await Promise.all(playlist.songs.map((s) => mapSong(s, includeTrackStreams)))
    : [];

  return {
    id: playlist.id,
    title: decodeHtml(playlist.title),
    description: decodeHtml(playlist.description || playlist.subtitle),
    owner: decodeHtml(playlist.owner?.name) || "JioSaavn",
    imageUrl: pickBestImage(playlist.images),
    color,
    isUserOwned: false,
    tracks,
    songCount: playlist.stats?.songCount ?? tracks.length,
  };
}

export async function mapArtist(artist: Models.Artist): Promise<ApiArtist> {
  const bioText =
    artist.profile?.bio?.map((b) => decodeHtml(b.text)).filter(Boolean).join("\n\n") ||
    decodeHtml(artist.subtitle) ||
    "";

  const topTracks = artist.songs?.top
    ? await Promise.all(artist.songs.top.map((s) => mapSong(s, true)))
    : [];

  const rawAlbums = [...(artist.albums?.top ?? []), ...(artist.albums?.latest ?? [])];
  const uniqueAlbums = Array.from(new Map(rawAlbums.map((a) => [a.id, a])).values());
  const albums = await Promise.all(uniqueAlbums.map((a) => mapAlbum(a, false)));

  return {
    id: artist.id,
    name: decodeHtml(artist.name),
    subtitle: decodeHtml(artist.subtitle),
    followerCount: artist.stats?.followerCount,
    fanCount: artist.stats?.fanCount,
    bio: bioText,
    imageUrl: pickBestImage(artist.images),
    isVerified: artist.flags?.isVerified,
    topTracks,
    albums,
  };
}
