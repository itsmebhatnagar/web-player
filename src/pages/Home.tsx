import { Loader2, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";
import type { HomeFeed } from "../types";

export function Home() {
  const { playQueue, history, settings } = usePlayer();
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHome = () => {
    setLoading(true);
    setError(null);
    api
      .getHome(settings.language)
      .then((data) => setFeed(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load home feed"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.language]);

  if (loading) {
    return (
      <Page className="flex min-h-[60vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading JioSaavn catalog...
      </Page>
    );
  }

  if (error || !feed) {
    return (
      <Page className="py-16 text-center">
        <p className="text-sm text-rose-400">{error || "Could not load catalog."}</p>
        <button
          type="button"
          onClick={loadHome}
          className="mt-4 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </Page>
    );
  }

  const featured = feed.featuredAlbum ?? feed.newAlbums[0] ?? null;
  const featuredPlaylist = feed.featuredPlaylist ?? feed.topPlaylists[0] ?? null;
  const featuredTone = toneFromKey(featured?.id || "featured");

  return (
    <Page>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {featured && (
          <div className="relative overflow-hidden rounded-3xl bg-ink-800 p-6 md:p-8">
            <CoverArt
              tone={featuredTone.tone}
              variant={featuredTone.variant}
              imageUrl={featured.imageUrl}
              alt={featured.title}
              className="pointer-events-none absolute -right-8 -top-10 h-72 w-72 opacity-50 md:h-80 md:w-80"
              rounded="rounded-3xl"
            />
            <div className="relative max-w-md">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">Featured album</p>
              <h1 className="mt-3 line-clamp-2 text-4xl font-extrabold tracking-tight md:text-5xl">
                {featured.title}
              </h1>
              <p className="mt-2 text-sm text-zinc-300">
                {featured.artistName}
                {featured.year ? ` · ${featured.year}` : ""}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (featured.tracks.length > 0) {
                      void playQueue(featured.tracks);
                    } else if (feed.trendingSongs.length > 0) {
                      void playQueue(feed.trendingSongs);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-950"
                >
                  <Play className="h-4 w-4 fill-current" /> Listen now
                </button>
                <Link
                  to={`/album/${featured.id}`}
                  className="inline-flex items-center rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium hover:bg-white/15"
                >
                  View album
                </Link>
              </div>
            </div>
            <div className="relative mt-10 flex gap-3">
              {feed.newAlbums.slice(1, 4).map((a) => {
                const t = toneFromKey(a.id);
                return (
                  <Link key={a.id} to={`/album/${a.id}`} className="w-20 overflow-hidden rounded-xl md:w-24">
                    <CoverArt
                      tone={t.tone}
                      variant={t.variant}
                      imageUrl={a.imageUrl}
                      alt={a.title}
                      className="aspect-square w-full"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {featuredPlaylist && (
          <div className="hidden flex-col justify-between rounded-3xl bg-ink-800 p-6 lg:flex">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Top playlist</p>
            <div>
              <h2 className="text-2xl font-bold">{featuredPlaylist.title}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-zinc-400">
                {featuredPlaylist.description || `Curated by ${featuredPlaylist.owner}`}
              </p>
              <Link
                to={`/playlist/${featuredPlaylist.id}`}
                className="mt-4 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/15"
              >
                Open playlist
              </Link>
            </div>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <Section
          title="Recently played"
          action={
            <Link to="/history" className="text-xs text-zinc-400 hover:text-white">
              View all
            </Link>
          }
        >
          <div className="space-y-1">
            {history.slice(0, 5).map((item, idx) => (
              <TrackRow
                key={item.id}
                track={item.track}
                index={idx + 1}
                queue={history.map((h) => h.track)}
              />
            ))}
          </div>
        </Section>
      )}

      {feed.newAlbums.length > 0 && (
        <Section title="New & trending albums">
          <RowCards>
            {feed.newAlbums.slice(0, 6).map((a) => (
              <AlbumCard
                key={a.id}
                to={`/album/${a.id}`}
                title={a.title}
                subtitle={a.artistName}
                imageUrl={a.imageUrl}
              />
            ))}
          </RowCards>
        </Section>
      )}

      {feed.topPlaylists.length > 0 && (
        <Section title="Recommended playlists">
          <RowCards>
            {feed.topPlaylists.slice(0, 6).map((p) => (
              <AlbumCard
                key={p.id}
                to={`/playlist/${p.id}`}
                title={p.title}
                subtitle={p.owner}
                imageUrl={p.imageUrl}
              />
            ))}
          </RowCards>
        </Section>
      )}

      {feed.trendingSongs.length > 0 && (
        <Section title="Trending songs">
          <div className="space-y-1">
            {feed.trendingSongs.slice(0, 8).map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx + 1}
                queue={feed.trendingSongs}
              />
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}
