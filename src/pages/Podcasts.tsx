import { Play, Podcast as PodcastIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, EmptyState, ErrorState, RowSkeleton } from "../components/States";
import { api } from "../lib/api";
import { formatTime } from "../lib/format";
import type { Episode, Podcast } from "../types";

export function Podcasts() {
  const [shows, setShows] = useState<Podcast[]>([]);
  const [latest, setLatest] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getPodcasts()
      .then((res) => {
        setShows(res.shows);
        setLatest(res.latestEpisodes);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load podcasts"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <Page>
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Podcasts</h1>
        <p className="mt-2 max-w-prose text-sm text-muted">
          Full episodes stream through the same transport bar — pause, skip and queue them like music.
        </p>
      </header>

      {loading ? (
        <div role="status" aria-label="Loading podcasts">
          <CardGridSkeleton count={6} />
          <div className="mt-8">
            <RowSkeleton rows={4} />
          </div>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          <Section title="Shows">
            {shows.length === 0 ? (
              <EmptyState
                icon={<PodcastIcon className="h-5 w-5" />}
                title="No shows available"
                hint="The podcast catalogue didn’t return anything this time — try again in a moment."
                action={
                  <button type="button" className="btn-secondary" onClick={load}>
                    Reload
                  </button>
                }
              />
            ) : (
              <RowCards>
                {shows.slice(0, 12).map((show) => (
                  <AlbumCard
                    key={show.id}
                    to={`/podcast/${show.id}`}
                    title={show.title}
                    subtitle={show.publisher}
                    imageUrl={show.imageUrl}
                  />
                ))}
              </RowCards>
            )}
          </Section>

          {latest.length > 0 && (
            <Section title="Latest episodes">
              <ol className="panel divide-y divide-line p-1.5">
                {latest.slice(0, 8).map((ep) => (
                  <li key={ep.id}>
                    <Link
                      to={`/podcast/${ep.podcastId}`}
                      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-raised/70"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-raised text-muted transition-colors group-hover:bg-accent-solid group-hover:text-on-accent">
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words leading-snug text-sm font-medium text-ink">{ep.title}</span>
                        <span className="block break-words leading-snug text-xs text-faint">{ep.podcastTitle || ep.podcastId}</span>
                      </span>
                      <span className="mono-data shrink-0 text-2xs text-muted">{formatTime(ep.duration)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </>
      )}
    </Page>
  );
}
