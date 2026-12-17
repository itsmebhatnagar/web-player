import { getHomeFeed, searchCatalog } from "./saavnService.js";
import type { UserBucket } from "../storage/store.js";
import type {
  ApiTrack,
  RecommendationPayload,
  RecommendationSection,
  TasteProfile,
} from "../types.js";

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; payload: RecommendationPayload }>();

export function invalidateRecommendations(bucketKey: string) {
  for (const key of cache.keys()) {
    if (key.startsWith(`${bucketKey}:`)) cache.delete(key);
  }
}

const LANGUAGE_LABELS: Record<string, string> = {
  hindi: "Hindi",
  english: "English",
  punjabi: "Punjabi",
  tamil: "Tamil",
  telugu: "Telugu",
  marathi: "Marathi",
  bengali: "Bengali",
  kannada: "Kannada",
  malayalam: "Malayalam",
  gujarati: "Gujarati",
  haryanvi: "Haryanvi",
  bhojpuri: "Bhojpuri",
};

function languageLabel(code: string): string {
  const clean = code.trim().toLowerCase();
  return LANGUAGE_LABELS[clean] ?? clean.charAt(0).toUpperCase() + clean.slice(1);
}

function trackArtistNames(track: Pick<ApiTrack, "artistName" | "artists">): string[] {
  const names = (track.artists ?? []).map((a) => a.name).filter(Boolean);
  if (names.length === 0 && track.artistName) names.push(track.artistName);
  return Array.from(new Set(names));
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export interface ScoredTaste {
  artistScores: Map<string, number>;
  artistDisplay: Map<string, string>;
  languageScores: Map<string, number>;
  plays: number;
  likes: number;
  skips: number;
  completions: number;
}

export function scoreTaste(bucket: UserBucket): ScoredTaste {
  const artistScores = new Map<string, number>();
  const artistDisplay = new Map<string, string>();
  const languageScores = new Map<string, number>();
  let plays = 0;
  let likes = 0;
  let skips = 0;
  let completions = 0;

  const bump = (map: Map<string, number>, key: string, delta: number) => {
    map.set(key, (map.get(key) ?? 0) + delta);
  };

  const addTrackSignal = (track: ApiTrack, weight: number) => {
    for (const name of trackArtistNames(track)) {
      const key = normalizeName(name);
      artistDisplay.set(key, name);
      bump(artistScores, key, weight);
    }
    if (track.language) {
      bump(languageScores, track.language.trim().toLowerCase(), weight);
    }
  };

  // A saved track is the strongest taste signal we have.
  for (const track of bucket.likedTracks) addTrackSignal(track, 5);
  likes = bucket.likedTracks.length;

  // Recent history counts more than older history.
  bucket.history.forEach((entry, index) => {
    addTrackSignal(entry.track, Math.max(3.5 - index * 0.07, 1));
  });

  // Playback telemetry: completions confirm taste, skips subtract from it.
  for (const event of bucket.events) {
    const compact: ApiTrack = {
      id: event.track.id,
      title: event.track.title,
      artistName: event.track.artistName,
      artistId: "",
      artists: event.track.artistNames.map((name) => ({ id: "", name })),
      albumId: "",
      albumTitle: event.track.albumTitle ?? "",
      duration: event.track.duration ?? 0,
      language: event.track.language,
    };
    if (event.action === "start") {
      plays += 1;
      addTrackSignal(compact, 0.6);
    } else if (event.action === "complete") {
      completions += 1;
      addTrackSignal(compact, 2.5);
    } else if (event.action === "skip") {
      skips += 1;
      addTrackSignal(compact, -1.6);
    } else if (event.action === "like") {
      addTrackSignal(compact, 4);
    } else if (event.action === "unlike") {
      addTrackSignal(compact, -3);
    }
  }

  return { artistScores, artistDisplay, languageScores, plays, likes, skips, completions };
}

function ranked(
  scores: Map<string, number>,
  display?: Map<string, string>,
): { key: string; name: string; score: number }[] {
  return [...scores.entries()]
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, name: display?.get(key) ?? key, score: Math.round(value * 10) / 10 }));
}

function buildProfile(taste: ScoredTaste, language: string): TasteProfile {
  const artists = ranked(taste.artistScores, taste.artistDisplay);
  const languages = ranked(taste.languageScores);
  if (languages.length === 0 && language) {
    for (const code of language.split(",")) {
      if (code.trim()) {
        const clean = code.trim().toLowerCase();
        languages.push({ key: clean, name: clean, score: 0 });
      }
    }
  }
  const basis: TasteProfile["basis"] =
    artists.length > 0 || taste.likes > 0 || taste.plays > 0 ? "personal" : "cold-start";
  return {
    basis,
    plays: taste.plays,
    likes: taste.likes,
    skips: taste.skips,
    completionRate:
      taste.plays > 0 ? Math.round((taste.completions / taste.plays) * 100) / 100 : 0,
    topArtists: artists.slice(0, 5).map(({ name, score }) => ({ name, score })),
    topLanguages: languages.slice(0, 3).map(({ key, score }) => ({
      name: languageLabel(key),
      score,
    })),
    updatedAt: new Date().toISOString(),
  };
}

function isSong(track: ApiTrack): boolean {
  return track.type !== "episode" && Boolean(track.id);
}

function dedupeTracks(tracks: ApiTrack[]): ApiTrack[] {
  const seen = new Set<string>();
  const out: ApiTrack[] = [];
  for (const track of tracks) {
    if (!track?.id || seen.has(track.id)) continue;
    seen.add(track.id);
    out.push(track);
  }
  return out;
}

async function fallbackSections(language: string): Promise<{ sections: RecommendationSection[]; reason: string }> {
  const feed = await getHomeFeed(language);
  const trending = dedupeTracks(feed.trendingSongs ?? []).slice(0, 10);
  const featured = dedupeTracks(feed.featuredAlbum?.tracks ?? []).slice(0, 8);
  const sections: RecommendationSection[] = [];
  if (trending.length > 0) {
    sections.push({
      id: "trending",
      title: "Trending on Paradox",
      subtitle: "The tracks everyone is playing today",
      reason: "Popular right now",
      tracks: trending,
    });
  }
  if (featured.length > 0 && feed.featuredAlbum) {
    sections.push({
      id: "featured-album",
      title: feed.featuredAlbum.title,
      subtitle: feed.featuredAlbum.artistName || "Featured album",
      reason: "Editor pick",
      tracks: featured,
    });
  }
  return { sections, reason: "Popular right now" };
}

export async function buildRecommendations(
  bucketKey: string,
  bucket: UserBucket,
  opts: { force?: boolean } = {},
): Promise<RecommendationPayload> {
  const language = bucket.settings.language || "hindi,english";
  const cacheKey = `${bucketKey}:${language}`;
  const cached = cache.get(cacheKey);
  if (!opts.force && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.payload;
  }

  const taste = scoreTaste(bucket);
  const profile = buildProfile(taste, language);

  const exclude = new Set<string>([
    ...bucket.likedTracks.map((t) => t.id),
    ...bucket.history.slice(0, 25).map((h) => h.track.id),
  ]);
  const used = new Set<string>(exclude);

  const takeFresh = (tracks: ApiTrack[], limit: number): ApiTrack[] => {
    const out: ApiTrack[] = [];
    for (const track of tracks) {
      if (!isSong(track) || used.has(track.id)) continue;
      used.add(track.id);
      out.push(track);
      if (out.length >= limit) break;
    }
    return out;
  };

  const sections: RecommendationSection[] = [];
  const topArtists = ranked(taste.artistScores, taste.artistDisplay).slice(0, 3);
  const topLanguages = ranked(taste.languageScores);
  const preferredLanguages =
    topLanguages.length > 0
      ? topLanguages.map((l) => l.key)
      : language
          .split(",")
          .map((l) => l.trim().toLowerCase())
          .filter(Boolean);

  if (topArtists.length > 0) {
    const artistResults = await Promise.allSettled(
      topArtists.map((artist) => searchCatalog(artist.name, 10)),
    );
    artistResults.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      const artist = topArtists[index];
      const fresh = takeFresh(result.value.tracks.filter(isSong), 8);
      if (fresh.length < 3) return;
      sections.push({
        id: `artist-${artist.key.replace(/[^a-z0-9]+/g, "-")}`,
        title: `Daily Mix ${sections.length + 1}`,
        subtitle: `${artist.name} and artists in the same lane`,
        reason: `Because you play ${artist.name}`,
        tracks: fresh,
      });
    });
  }

  // Language-based discovery: fill with trending tracks in the listener's languages.
  const languageSeeds = preferredLanguages.slice(0, topArtists.length > 0 ? 1 : 2);
  const languageFeeds = await Promise.allSettled(
    languageSeeds.map((code) => getHomeFeed(code)),
  );
  languageFeeds.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const code = languageSeeds[index];
    const label = languageLabel(code);
    const tracks = takeFresh(dedupeTracks(result.value.trendingSongs ?? []), 8);
    if (tracks.length === 0) return;
    const isTopLanguage = topLanguages[0]?.key === code;
    sections.push({
      id: `language-${code}`,
      title: `Fresh in ${label}`,
      subtitle: isTopLanguage
        ? "Trending tracks in the language you play most"
        : "Trending tracks matched to your library",
      reason: isTopLanguage ? `Your #1 language is ${label}` : `You also listen to ${label}`,
      tracks,
    });
  });

  // Rediscovery: bring back tracks played a while ago that are not saved yet.
  const oldHistory = bucket.history.slice(4, 24).map((h) => h.track);
  const rediscover = takeFresh(
    oldHistory.filter((t) => isSong(t) && !bucket.likedTracks.some((l) => l.id === t.id)),
    6,
  );
  if (rediscover.length >= 2) {
    sections.push({
      id: "rediscover",
      title: "Rediscover",
      subtitle: "Tracks from your earlier sessions",
      reason: "From your listening history",
      tracks: rediscover,
    });
  }

  if (sections.length === 0) {
    const fallback = await fallbackSections(preferredLanguages[0] ?? language);
    sections.push(...fallback.sections);
  }

  const payload: RecommendationPayload = {
    sections: sections.slice(0, 4),
    profile,
    generatedAt: new Date().toISOString(),
  };
  cache.set(cacheKey, { at: Date.now(), payload });
  return payload;
}
