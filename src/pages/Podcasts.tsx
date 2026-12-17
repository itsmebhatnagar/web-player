import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Episode, Podcast } from "../types";

export function Podcasts() {
  const [shows, setShows] = useState<Podcast[]>([]);
  const [latestEpisodes, setLatestEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getPodcasts()
      .then((res) => {
        setShows(res.shows);
        setLatestEpisodes(res.latestEpisodes);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load podcasts"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading podcasts...
      </Page>
    );
  }

  if (error) return <Page>{error}</Page>;

  const featured = shows[0];

  return (
    <Page>
      <h1 className="text-3xl font-extrabold">Podcasts</h1>

      {featured && (
        <Link
          to={`/podcast/${featured.token || featured.id}`}
          className="mt-6 flex overflow-hidden rounded-3xl bg-ink-800 transition hover:bg-ink-700"
        >
          <CoverArt
            tone={toneFromKey(featured.id).tone}
            variant={toneFromKey(featured.id).variant}
            imageUrl={featured.imageUrl}
            alt={featured.title}
            className="hidden h-56 w-56 shrink-0 sm:block"
            rounded="rounded-none"
          />
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Featured show</p>
            <h2 className="mt-2 text-3xl font-extrabold">{featured.title}</h2>
            <p className="mt-2 max-w-md text-sm text-zinc-400">{featured.description}</p>
            <p className="mt-4 text-xs text-zinc-500">{featured.publisher}</p>
          </div>
        </Link>
      )}

      {shows.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold">Shows</h2>
          <RowCards>
            {shows.map((p) => (
              <AlbumCard
                key={p.id}
                to={`/podcast/${p.token || p.id}`}
                title={p.title}
                subtitle={p.publisher}
                imageUrl={p.imageUrl}
              />
            ))}
          </RowCards>
        </>
      )}

      {latestEpisodes.length > 0 && featured && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold">Latest episodes</h2>
          <div className="space-y-2">
            {latestEpisodes.map((e) => (
              <Link
                key={e.id}
                to={`/podcast/${featured.token || featured.id}`}
                className="flex items-center justify-between rounded-xl bg-ink-800/60 px-4 py-3 hover:bg-ink-700"
              >
                <div>
                  <div className="font-medium">{e.title}</div>
                  <div className="text-xs text-zinc-500">
                    {e.date ? `${e.date} · ` : ""}
                    {formatTime(e.duration)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
