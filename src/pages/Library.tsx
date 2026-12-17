import { Clock, Disc3, Heart, ListMusic, Mic2, Play, Plus, Podcast, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, EmptyState, ErrorState } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import type { HomeFeed } from "../types";

type Tab = "playlists" | "artists" | "albums" | "podcasts";

const TABS: { id: Tab; label: string; icon: typeof ListMusic }[] = [
  { id: "playlists", label: "Playlists", icon: ListMusic },
  { id: "artists", label: "Artists", icon: Users },
  { id: "albums", label: "Albums", icon: Disc3 },
  { id: "podcasts", label: "Podcasts", icon: Podcast },
];

export function Library() {
  const { playlists, likedTracks, history, user, isGuest, playQueue, libraryReady } = usePlayer();
  const [tab, setTab] = useState<Tab>("playlists");
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getHome()
      .then(setFeed)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load your library picks"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const artists = useMemo(() => {
    const map = new Map<string, { id: string; name: string; imageUrl?: string }>();
    [...likedTracks, ...history.map((h) => h.track)].forEach((t) => {
      if (!t.artistId || !t.artistName || map.has(t.artistId)) return;
      map.set(t.artistId, { id: t.artistId, name: t.artistName });
    });
    return [...map.values()];
  }, [likedTracks, history]);

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {user ? `${user.name}’s collection` : "Your collection"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {playlists.length} playlists · {likedTracks.length} liked songs · {history.length} in history
            {isGuest ? " · stored on this browser until you sign in" : " · synced to your account"}
          </p>
        </div>
        <Link to="/create-playlist" className="btn-primary">
          <Plus className="h-4 w-4" /> New playlist
        </Link>
      </header>

      {history.length > 0 && (
        <Section title="Recently played">
          <div className="scroll-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            {history.slice(0, 8).map((item) => (
              <div key={item.id} className="w-[150px] shrink-0 sm:w-[168px]">
                <AlbumCard
                  to={item.track.albumId ? `/album/${item.track.albumId}` : "/history"}
                  title={item.track.title}
                  subtitle={item.track.artistName}
                  imageUrl={item.track.imageUrl}
                />
              </div>
            ))}
          </div>
        </Section>
      )}

      <div className="mt-8 flex flex-wrap gap-1.5" role="tablist" aria-label="Library filters">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex min-h-[2.5rem] items-center gap-2 rounded-lg border px-3.5 text-sm font-bold transition-colors ${
              tab === id
                ? "border-accent bg-accent-soft text-accent-ink"
                : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-5" role="tabpanel">
        {tab === "playlists" && (
          <>
            {playlists.length > 0 && (
              <RowCards>
                {playlists.map((pl) => (
                  <AlbumCard
                    key={pl.id}
                    to={`/playlist/${pl.id}`}
                    title={pl.title}
                    subtitle={`${pl.owner} · ${pl.songCount ?? pl.tracks.length} tracks`}
                    imageUrl={pl.imageUrl}
                  />
                ))}
              </RowCards>
            )}
            <div className="mt-6">
              <h2 className="mb-2.5 text-2xs font-bold uppercase tracking-[0.1em] text-faint">Picks</h2>
              {loading ? (
                <CardGridSkeleton count={5} />
              ) : error ? (
                <ErrorState message={error} onRetry={load} />
              ) : feed && feed.topPlaylists.length > 0 ? (
                <RowCards>
                  {feed.topPlaylists.slice(0, 10).map((pl) => (
                    <AlbumCard
                      key={pl.id}
                      to={`/playlist/${pl.id}`}
                      title={pl.title}
                      subtitle={pl.owner}
                      imageUrl={pl.imageUrl}
                    />
                  ))}
                </RowCards>
              ) : (
                <EmptyState
                  icon={<ListMusic className="h-5 w-5" />}
                  title="No playlists to recommend yet"
                  hint="Search for music and save tracks into your first playlist."
                />
              )}
            </div>
          </>
        )}

        {tab === "artists" && (
          artists.length > 0 ? (
            <RowCards>
              {artists.map((artist) => (
                <AlbumCard
                  key={artist.id}
                  to={`/artist/${artist.id}`}
                  title={artist.name}
                  subtitle="Artist in your library"
                  imageUrl={artist.imageUrl}
                />
              ))}
            </RowCards>
          ) : (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No artists yet"
              hint="Like a song or play a few tracks — artists you listen to show up here."
              action={
                <Link to="/search" className="btn-secondary">
                  Find artists
                </Link>
              }
            />
          )
        )}

        {tab === "albums" && (loading ? (
          <CardGridSkeleton count={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : feed && feed.newAlbums.length > 0 ? (
          <RowCards>
            {feed.newAlbums.map((album) => (
              <AlbumCard
                key={album.id}
                to={`/album/${album.id}`}
                title={album.title}
                subtitle={album.artistName}
                imageUrl={album.imageUrl}
              />
            ))}
          </RowCards>
        ) : (
          <EmptyState icon={<Disc3 className="h-5 w-5" />} title="No albums to show" hint="Browse new releases from the home screen." />
        ))}

        {tab === "podcasts" && (
          <EmptyState
            icon={<Podcast className="h-5 w-5" />}
            title="Discover podcasts"
            hint="Shows and latest episodes live in the podcasts tab — pick one for your commute."
            action={
              <Link to="/podcasts" className="btn-secondary">
                Browse podcasts
              </Link>
            }
          />
        )}
      </div>

      {libraryReady && likedTracks.length > 0 && (
        <Section
          title="On repeat"
          action={
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary px-3 text-2xs" onClick={() => void playQueue(likedTracks)}>
                <Play className="h-3.5 w-3.5" /> Play
              </button>
              <Link to="/liked" className="text-2xs font-bold uppercase tracking-[0.08em] text-accent-ink hover:underline">
                View all
              </Link>
            </div>
          }
        >
          <div className="panel p-2 sm:p-3">
            {likedTracks.slice(0, 4).map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} queue={likedTracks} />
            ))}
          </div>
        </Section>
      )}

      {libraryReady && history.length === 0 && likedTracks.length === 0 && playlists.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={<Heart className="h-5 w-5" />}
            title="Your library starts with one play"
            hint="Search for a song, hit play, and Paradox remembers it across sessions and devices."
            action={
              <Link to="/search" className="btn-primary">
                <Mic2 className="h-3.5 w-3.5" /> Search music
              </Link>
            }
          />
        </div>
      )}

      {history.length > 0 && (
        <p className="mt-8 flex items-center gap-2 text-xs text-faint">
          <Clock className="h-3.5 w-3.5" /> Listening history updates the recommendation engine after each session.
        </p>
      )}
    </Page>
  );
}
