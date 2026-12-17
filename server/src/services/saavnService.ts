import {
  Album,
  Artist,
  Extras,
  Playlist,
  Song,
  fetchFromSaavn,
  type Models,
} from "@saavn-labs/sdk";
import {
  decodeHtml,
  extractTokenFromUrl,
  initSaavnSdk,
  mapAlbum,
  mapArtist,
  mapPlaylist,
  mapSong,
  pickBestImage,
  resolveStreamUrls,
} from "../config/saavn.js";
import type {
  ApiAlbum,
  ApiArtist,
  ApiEpisode,
  ApiPlaylist,
  ApiPodcast,
  ApiTrack,
  AudioQuality,
} from "../types.js";

initSaavnSdk();

const PLAYLIST_COLORS = [
  "#a855f7",
  "#22d3ee",
  "#84cc16",
  "#14b8a6",
  "#f59e0b",
  "#ec4899",
  "#3b82f6",
];

interface RawLaunchItem {
  id: string;
  title?: string;
  name?: string;
  subtitle?: string;
  type?: string;
  image?: string;
  perma_url?: string;
  more_info?: Record<string, unknown>;
}

interface RawLaunchData {
  new_trending?: RawLaunchItem[];
  top_playlists?: RawLaunchItem[];
  new_albums?: RawLaunchItem[];
  charts?: RawLaunchItem[];
  browse_discover?: RawLaunchItem[];
}

function mapRawMiniAlbum(item: RawLaunchItem): ApiAlbum {
  const more = item.more_info ?? {};
  const artistMap = (more.artistMap as { primary_artists?: Array<{ id?: string; name?: string }> } | undefined);
  const primaryArtist = artistMap?.primary_artists?.[0];
  return {
    id: item.id,
    title: decodeHtml(item.title ?? item.name),
    subtitle: decodeHtml(item.subtitle),
    artistId: primaryArtist?.id ?? "",
    artistName: decodeHtml(primaryArtist?.name ?? item.subtitle) || "JioSaavn",
    year: typeof more.release_date === "string" ? Number(more.release_date.slice(0, 4)) || undefined : undefined,
    imageUrl: pickBestImage(item.image),
    language: typeof more.language === "string" ? more.language : undefined,
    tracks: [],
  };
}

function mapRawMiniPlaylist(item: RawLaunchItem, index = 0): ApiPlaylist {
  const more = item.more_info ?? {};
  return {
    id: item.id,
    title: decodeHtml(item.title ?? item.name),
    description: decodeHtml(item.subtitle),
    owner: decodeHtml(typeof more.firstname === "string" ? more.firstname : "JioSaavn") || "JioSaavn",
    imageUrl: pickBestImage(item.image),
    color: PLAYLIST_COLORS[index % PLAYLIST_COLORS.length],
    isUserOwned: false,
    tracks: [],
    songCount: typeof more.song_count === "string" || typeof more.song_count === "number"
      ? Number(more.song_count)
      : undefined,
  };
}

const HOME_FEED_TTL_MS = 5 * 60 * 1000;
type HomeFeedData = Awaited<ReturnType<typeof buildHomeFeed>>;
const homeFeedCache = new Map<string, { at: number; feed: HomeFeedData }>();
const homeFeedInflight = new Map<string, Promise<HomeFeedData>>();

export async function getHomeFeed(language = "hindi,english"): Promise<HomeFeedData> {
  const cached = homeFeedCache.get(language);
  if (cached && Date.now() - cached.at < HOME_FEED_TTL_MS) return cached.feed;
  const inflight = homeFeedInflight.get(language);
  if (inflight) return inflight;

  const promise = buildHomeFeed(language)
    .then((feed) => {
      homeFeedCache.set(language, { at: Date.now(), feed });
      if (homeFeedCache.size > 8) {
        const oldest = homeFeedCache.keys().next().value;
        if (oldest !== undefined) homeFeedCache.delete(oldest);
      }
      return feed;
    })
    .finally(() => homeFeedInflight.delete(language));
  homeFeedInflight.set(language, promise);
  return promise;
}

async function buildHomeFeed(language: string) {
  const primaryLanguage = language.split(",")[0]?.trim() || "hindi";

  const [launchRes, trendingAlbumsRes, trendingPlaylistsRes, trendingAllRes] =
    await Promise.allSettled([
      fetchFromSaavn({
        call: "webapi.getLaunchData",
        context: "web6dot0",
        params: { api_version: 4, _format: "json", _marker: 0 },
      }),
      Album.getTrending({ language: primaryLanguage }),
      Playlist.getTrending({ language: primaryLanguage }),
      Extras.getTrendingAll(),
    ]);

  const launch =
    launchRes.status === "fulfilled" && launchRes.value.ok
      ? ((launchRes.value.data ?? {}) as RawLaunchData)
      : {};

  const trendingAlbums: ApiAlbum[] =
    trendingAlbumsRes.status === "fulfilled"
      ? await Promise.all(trendingAlbumsRes.value.slice(0, 12).map((a) => mapAlbum(a, false)))
      : [];

  const trendingPlaylists: ApiPlaylist[] =
    trendingPlaylistsRes.status === "fulfilled"
      ? await Promise.all(
          trendingPlaylistsRes.value
            .slice(0, 12)
            .map((p, idx) => mapPlaylist(p, false, PLAYLIST_COLORS[idx % PLAYLIST_COLORS.length])),
        )
      : [];

  const trendingAll =
    trendingAllRes.status === "fulfilled" ? trendingAllRes.value : [];

  const rawAlbums = (launch.new_albums ?? []).filter((x) => x.type === "album");
  const newAlbums: ApiAlbum[] =
    trendingAlbums.length > 0
      ? trendingAlbums
      : rawAlbums.map(mapRawMiniAlbum);

  const launchAlbums: ApiAlbum[] = rawAlbums.map(mapRawMiniAlbum);
  const allAlbumsMap = new Map<string, ApiAlbum>();
  for (const a of [...newAlbums, ...launchAlbums]) {
    if (a.id && !allAlbumsMap.has(a.id)) allAlbumsMap.set(a.id, a);
  }
  const combinedAlbums = Array.from(allAlbumsMap.values());

  const launchPlaylists = [
    ...(launch.charts ?? []),
    ...(launch.top_playlists ?? []),
  ]
    .filter((x) => x.id)
    .map((p, idx) => mapRawMiniPlaylist(p, idx));

  const allPlaylistsMap = new Map<string, ApiPlaylist>();
  for (const p of [...trendingPlaylists, ...launchPlaylists]) {
    if (p.id && !allPlaylistsMap.has(p.id)) allPlaylistsMap.set(p.id, p);
  }
  const combinedPlaylists = Array.from(allPlaylistsMap.values());

  // Hydrate the featured items alongside the trending songs so the home feed waits once, not thrice.
  const hydrateFeaturedAlbum = async (): Promise<ApiAlbum | null> => {
    const base = combinedAlbums[0] ?? null;
    if (!base) return null;
    try {
      const fullFeatured = await Album.getById({ albumId: base.id });
      return await mapAlbum(fullFeatured, true);
    } catch {
      return base;
    }
  };

  const hydrateFeaturedPlaylist = async (): Promise<ApiPlaylist | null> => {
    const base = combinedPlaylists[0] ?? null;
    if (!base || base.tracks.length > 0) return base;
    try {
      const fullPl = await Playlist.getById({ playlistId: base.id });
      return await mapPlaylist(fullPl, false, base.color);
    } catch {
      return base;
    }
  };

  const trendingSongsRaw = trendingAll.filter(
    (item): item is Models.Song => item.type === "song",
  );

  const [featuredAlbum, featuredPlaylist, trendingSongs] = await Promise.all([
    hydrateFeaturedAlbum(),
    hydrateFeaturedPlaylist(),
    Promise.all(trendingSongsRaw.slice(0, 10).map((s) => mapSong(s, true))),
  ]);

  const browseCategories = (launch.browse_discover ?? [])
    .filter((c) => c.title)
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      title: decodeHtml(c.title),
      imageUrl: pickBestImage(c.image),
    }));

  return {
    featuredAlbum,
    featuredPlaylist,
    newAlbums: combinedAlbums.slice(0, 12),
    topPlaylists: combinedPlaylists.slice(0, 12),
    trendingSongs,
    browseCategories:
      browseCategories.length > 0
        ? browseCategories
        : [
            { id: "top-hits", title: "Top Hits" },
            { id: "bollywood", title: "Bollywood" },
            { id: "punjabi", title: "Punjabi" },
            { id: "indie", title: "Indie" },
            { id: "lofi", title: "Lo-Fi" },
            { id: "romance", title: "Romance" },
            { id: "workout", title: "Workout" },
            { id: "podcasts", title: "Podcasts" },
          ],
  };
}

export async function searchCatalog(query: string, limit = 15) {
  const q = query.trim();
  if (!q) {
    return {
      tracks: [] as ApiTrack[],
      albums: [] as ApiAlbum[],
      artists: [] as ApiArtist[],
      playlists: [] as ApiPlaylist[],
      podcasts: [] as ApiPodcast[],
    };
  }

  const [songsRes, albumsRes, artistsRes, playlistsRes, autocompleteRes] =
    await Promise.allSettled([
      Song.search({ query: q, limit, offset: 1 }),
      Album.search({ query: q, limit: Math.min(limit, 12), offset: 1 }),
      Artist.search({ query: q, limit: Math.min(limit, 10), offset: 1 }),
      Playlist.search({ query: q, limit: Math.min(limit, 12), offset: 1 }),
      fetchFromSaavn({
        call: "autocomplete.get",
        params: { query: q, _format: "json", _marker: 0, cc: "in" },
      }),
    ]);

  const tracks =
    songsRes.status === "fulfilled"
      ? await Promise.all(songsRes.value.results.map((s) => mapSong(s, true)))
      : [];

  const albums =
    albumsRes.status === "fulfilled"
      ? await Promise.all(albumsRes.value.results.map((a) => mapAlbum(a, false)))
      : [];

  const artists: ApiArtist[] =
    artistsRes.status === "fulfilled"
      ? artistsRes.value.results.map((a) => ({
          id: a.id,
          name: decodeHtml(a.name),
          subtitle: decodeHtml(a.subtitle),
          followerCount: a.stats?.followerCount,
          fanCount: a.stats?.fanCount,
          bio: decodeHtml(a.subtitle),
          imageUrl: pickBestImage(a.images),
          topTracks: [],
          albums: [],
        }))
      : [];

  const playlists =
    playlistsRes.status === "fulfilled"
      ? await Promise.all(
          playlistsRes.value.results.map((p, idx) =>
            mapPlaylist(p, false, PLAYLIST_COLORS[idx % PLAYLIST_COLORS.length]),
          ),
        )
      : [];

  const acData =
    autocompleteRes.status === "fulfilled" && autocompleteRes.value.ok
      ? (autocompleteRes.value.data as {
          shows?: { data?: RawLaunchItem[] };
        })
      : undefined;

  const podcasts: ApiPodcast[] = (acData?.shows?.data ?? []).map((show) => ({
    id: show.id,
    token: extractTokenFromUrl(show.perma_url),
    title: decodeHtml(show.title),
    publisher: decodeHtml(show.subtitle) || "JioSaavn Podcasts",
    description: decodeHtml(typeof show.more_info?.description === "string" ? show.more_info.description : show.subtitle),
    imageUrl: pickBestImage(show.image),
    episodes: [],
  }));

  return { tracks, albums, artists, playlists, podcasts };
}

export async function getSongById(songId: string, quality: AudioQuality = "320kbps"): Promise<ApiTrack | null> {
  const res = await Song.getById({ songIds: songId });
  const song = res.songs[0];
  if (!song) return null;
  const mapped = await mapSong(song, true);
  if (mapped.encryptedMediaUrl) {
    const streams = await resolveStreamUrls(mapped.encryptedMediaUrl, quality);
    mapped.streamUrl = streams.streamUrl ?? mapped.streamUrl;
    mapped.streamUrls = streams.streamUrls;
  }
  return mapped;
}

export async function getSongLyrics(songId: string): Promise<{ lines: string[]; copyright?: string; snippet?: string }> {
  const res = await fetchFromSaavn({
    call: "lyrics.getLyrics",
    params: { lyrics_id: songId },
  });

  const data = (res.data ?? {}) as {
    lyrics?: string;
    lyrics_copyright?: string;
    snippet?: string;
  };

  if (!data.lyrics) {
    const song = await getSongById(songId).catch(() => null);
    if (song?.lyricsSnippet) {
      return { lines: [song.lyricsSnippet], snippet: song.lyricsSnippet };
    }
    return { lines: [] };
  }

  const lines = decodeHtml(data.lyrics)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l, idx, arr) => l.length > 0 || (idx > 0 && arr[idx - 1].length > 0));

  return {
    lines,
    copyright: decodeHtml(data.lyrics_copyright),
    snippet: decodeHtml(data.snippet),
  };
}

export async function getAlbumById(albumId: string): Promise<ApiAlbum> {
  const album = await Album.getById({ albumId });
  return mapAlbum(album, true);
}

export async function getArtistById(artistId: string): Promise<ApiArtist> {
  const artist = await Artist.getById({ artistId });
  return mapArtist(artist);
}

export async function getSaavnPlaylistById(playlistId: string): Promise<ApiPlaylist> {
  const playlist = await Playlist.getById({ playlistId });
  return mapPlaylist(playlist, true);
}

export async function getRadioTracks(seedId: string): Promise<{ title: string; imageUrl?: string; tracks: ApiTrack[] }> {
  let songIds: string[] = [];
  let title = "Radio Station";
  let imageUrl: string | undefined;

  // Try treating seedId as an album first, then song, then artist
  try {
    const album = await Album.getById({ albumId: seedId });
    title = `${decodeHtml(album.title)} Radio`;
    imageUrl = pickBestImage(album.images);
    songIds = (album.songs ?? []).slice(0, 5).map((s: Models.Song) => s.id);
  } catch {
    try {
      const songRes = await Song.getById({ songIds: seedId });
      const song = songRes.songs[0];
      if (song) {
        title = `${decodeHtml(song.title)} Radio`;
        imageUrl = pickBestImage(song.images);
        songIds = [song.id];
      }
    } catch {
      try {
        const artist = await Artist.getById({ artistId: seedId });
        title = `${decodeHtml(artist.name)} Radio`;
        imageUrl = pickBestImage(artist.images);
        songIds = (artist.songs?.top ?? []).slice(0, 5).map((s: Models.Song) => s.id);
      } catch {
        // Fallback below
      }
    }
  }

  if (songIds.length === 0) {
    const trending = await Extras.getTrendingAll();
    const firstSong = trending.find((t): t is Models.Song => t.type === "song");
    if (firstSong) {
      songIds = [firstSong.id];
      title = `${decodeHtml(firstSong.title)} Radio`;
      imageUrl = pickBestImage(firstSong.images);
    }
  }

  if (songIds.length === 0) {
    return { title, imageUrl, tracks: [] };
  }

  const station = await Extras.createEntityStation({ songIds });
  const stationRes = await Song.getByStationId({
    stationId: station.stationId,
    limit: 20,
  });

  const tracks = await Promise.all(stationRes.songs.map((s) => mapSong(s, true)));
  return { title, imageUrl, tracks };
}

interface RawShowDetails {
  show_details?: {
    id?: string;
    title?: string;
    subtitle?: string;
    header_desc?: string;
    perma_url?: string;
    image?: string;
    more_info?: {
      description?: string;
      partner_name?: string;
      release_date?: string;
    };
  };
  episodes?: Array<{
    id: string;
    title?: string;
    subtitle?: string;
    header_desc?: string;
    image?: string;
    more_info?: {
      duration?: string | number;
      release_date?: string;
      encrypted_media_url?: string;
      description?: string;
    };
  }>;
}

export async function getPodcastDirectory(): Promise<{
  shows: ApiPodcast[];
  latestEpisodes: ApiEpisode[];
}> {
  const queries = ["stories", "podcast", "tech", "hindi"];
  const responses = await Promise.allSettled(
    queries.map((query) =>
      fetchFromSaavn({
        call: "autocomplete.get",
        params: { query, _format: "json", _marker: 0, cc: "in" },
      }),
    ),
  );

  const showsMap = new Map<string, ApiPodcast>();
  for (const r of responses) {
    if (r.status !== "fulfilled" || !r.value.ok) continue;
    const data = r.value.data as {
      shows?: { data?: Array<RawLaunchItem & { description?: string }> };
    };
    for (const s of data.shows?.data ?? []) {
      if (!s.id || showsMap.has(s.id)) continue;
      const token = extractTokenFromUrl(s.perma_url);
      if (!token) continue;
      showsMap.set(s.id, {
        id: s.id,
        token,
        title: decodeHtml(s.title),
        publisher: decodeHtml(s.subtitle) || "JioSaavn Podcasts",
        description: decodeHtml(s.description || s.subtitle) || "Podcast show on JioSaavn",
        imageUrl: pickBestImage(s.image),
        episodes: [],
      });
    }
  }

  const shows = Array.from(showsMap.values()).slice(0, 12);
  let latestEpisodes: ApiEpisode[] = [];

  if (shows[0]) {
    try {
      const firstShow = await getPodcastById(shows[0].token || shows[0].id);
      shows[0] = firstShow;
      latestEpisodes = firstShow.episodes.slice(0, 8);
    } catch {
      // Ignore if first show fetch fails
    }
  }

  return { shows, latestEpisodes };
}

export async function getPodcastById(idOrToken: string): Promise<ApiPodcast> {
  let token = idOrToken;

  // If numeric show ID was passed, resolve its permalink token from autocomplete/search
  if (/^\d+$/.test(idOrToken)) {
    const dir = await getPodcastDirectory();
    const found = dir.shows.find((s) => s.id === idOrToken);
    if (found?.token) token = found.token;
  }

  const res = await fetchFromSaavn({
    call: "webapi.get",
    params: {
      token,
      type: "show",
      season_number: 1,
      sort_order: "desc",
      api_version: 4,
      _format: "json",
      _marker: 0,
    },
  });

  const data = (res.data ?? {}) as RawShowDetails;
  const details = data.show_details;
  if (!details?.id) {
    throw new Error("Podcast show not found");
  }

  const episodes: ApiEpisode[] = await Promise.all(
    (data.episodes ?? []).map(async (ep) => {
      const enc = ep.more_info?.encrypted_media_url;
      const streams = await resolveStreamUrls(enc, "160kbps");
      return {
        id: ep.id,
        title: decodeHtml(ep.title),
        description: decodeHtml(ep.more_info?.description || ep.header_desc || ep.subtitle),
        duration: Number(ep.more_info?.duration) || 0,
        date: ep.more_info?.release_date ?? "",
        podcastId: details.id!,
        podcastTitle: decodeHtml(details.title),
        imageUrl: pickBestImage(ep.image || details.image),
        encryptedMediaUrl: enc,
        streamUrl: streams.streamUrl,
      };
    }),
  );

  return {
    id: details.id,
    token: extractTokenFromUrl(details.perma_url) || token,
    title: decodeHtml(details.title),
    publisher: decodeHtml(details.more_info?.partner_name || details.subtitle) || "JioSaavn Podcasts",
    description: decodeHtml(details.more_info?.description || details.header_desc || details.subtitle),
    imageUrl: pickBestImage(details.image),
    episodes,
  };
}
