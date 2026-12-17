import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { Page } from "../components/Page";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import type { Album, Artist, Playlist, Podcast } from "../types";

const tabs = ["Playlists", "Artists", "Albums", "Podcasts"] as const;

export function Library() {
  const { playlists: userPlaylists, history, likedTracks } = usePlayer();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Playlists");
  const [sort, setSort] = useState<"recents" | "az">("recents");
  const [discoverAlbums, setDiscoverAlbums] = useState<Album[]>([]);
  const [discoverPlaylists, setDiscoverPlaylists] = useState<Playlist[]>([]);
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([api.getHome(), api.getPodcasts()])
      .then(([homeRes, podRes]) => {
        if (homeRes.status === "fulfilled") {
          setDiscoverAlbums(homeRes.value.newAlbums);
          setDiscoverPlaylists(homeRes.value.topPlaylists);
        }
        if (podRes.status === "fulfilled") {
          setPodcasts(podRes.value.shows);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const allPlaylists = useMemo(() => {
    const merged = [...userPlaylists, ...discoverPlaylists];
    const deduped = Array.from(new Map(merged.map((p) => [p.id, p])).values());
    return sort === "az" ? [...deduped].sort((a, b) => a.title.localeCompare(b.title)) : deduped;
  }, [userPlaylists, discoverPlaylists, sort]);

  const allAlbums = useMemo(() => {
    return sort === "az"
      ? [...discoverAlbums].sort((a, b) => a.title.localeCompare(b.title))
      : discoverAlbums;
  }, [discoverAlbums, sort]);

  const artistsFromLibrary = useMemo(() => {
    const map = new Map<string, Artist>();
    for (const track of [...likedTracks, ...history.map((h) => h.track)]) {
      for (const a of track.artists ?? []) {
        if (a.id && !map.has(a.id)) {
          map.set(a.id, {
            id: a.id,
            name: a.name,
            imageUrl: a.imageUrl || track.imageUrl,
            bio: "",
            topTracks: [],
            albums: [],
          });
        }
      }
    }
    for (const alb of discoverAlbums) {
      if (alb.artistId && !map.has(alb.artistId)) {
        map.set(alb.artistId, {
          id: alb.artistId,
          name: alb.artistName,
          imageUrl: alb.imageUrl,
          bio: "",
          topTracks: [],
          albums: [],
        });
      }
    }
    const list = Array.from(map.values());
    return sort === "az" ? list.sort((a, b) => a.name.localeCompare(b.name)) : list;
  }, [likedTracks, history, discoverAlbums, sort]);

  const sortedPodcasts = useMemo(() => {
    return sort === "az" ? [...podcasts].sort((a, b) => a.title.localeCompare(b.title)) : podcasts;
  }, [podcasts, sort]);

  return (
    <Page>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Library</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/create-playlist"
            className="rounded-full bg-pulse-500 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            New playlist
          </Link>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "recents" | "az")}
            className="rounded-full bg-ink-800 px-3 py-1.5 text-xs text-zinc-300 outline-none"
          >
            <option value="recents">Recents</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === t ? "bg-white text-ink-950" : "bg-ink-800 text-zinc-400"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-10 flex items-center text-sm text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-pulse-400" />
          Loading library...
        </div>
      ) : (
        <div className="mt-6">
          {tab === "Playlists" && (
            <RowCards>
              {allPlaylists.map((p) => (
                <AlbumCard
                  key={p.id}
                  to={`/playlist/${p.id}`}
                  title={p.title}
                  subtitle={p.isUserOwned ? `${p.owner} · ${p.tracks.length} songs` : p.owner}
                  imageUrl={p.imageUrl ?? p.tracks[0]?.imageUrl}
                />
              ))}
            </RowCards>
          )}
          {tab === "Albums" && (
            <RowCards>
              {allAlbums.map((a) => (
                <AlbumCard
                  key={a.id}
                  to={`/album/${a.id}`}
                  title={a.title}
                  subtitle={a.artistName}
                  imageUrl={a.imageUrl}
                />
              ))}
            </RowCards>
          )}
          {tab === "Artists" && (
            <RowCards>
              {artistsFromLibrary.map((a) => (
                <AlbumCard
                  key={a.id}
                  to={`/artist/${a.id}`}
                  title={a.name}
                  subtitle="Artist"
                  imageUrl={a.imageUrl}
                />
              ))}
            </RowCards>
          )}
          {tab === "Podcasts" && (
            <RowCards>
              {sortedPodcasts.map((p) => (
                <AlbumCard
                  key={p.id}
                  to={`/podcast/${p.token || p.id}`}
                  title={p.title}
                  subtitle={p.publisher}
                  imageUrl={p.imageUrl}
                />
              ))}
            </RowCards>
          )}
        </div>
      )}
    </Page>
  );
}
