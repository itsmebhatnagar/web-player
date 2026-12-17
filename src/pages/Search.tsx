import { Search as SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, EmptyState, ErrorState } from "../components/States";
import { api } from "../lib/api";
import type { HomeFeed } from "../types";

const QUICK = [
  "Arijit Singh",
  "Shreya Ghoshal",
  "Punjabi hits",
  "Lo-fi beats",
  "A. R. Rahman",
  "Top podcasts",
];

export function Search() {
  const [feed, setFeed] = useState<HomeFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getHome()
      .then(setFeed)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load search picks"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Page>
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Search</h1>
        <p className="mt-2 text-sm text-muted">
          Use the search bar above — try “Kesariya”, “Pritam” or “true crime”.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <Link
              key={q}
              to={`/search/results?q=${encodeURIComponent(q)}`}
              className="inline-flex min-h-[2.25rem] items-center rounded-lg border border-line bg-surface px-3 text-xs text-muted transition-colors hover:border-accent hover:text-accent-ink"
            >
              {q}
            </Link>
          ))}
        </div>
      </header>

      <Section title="Browse">
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : feed && feed.browseCategories.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {feed.browseCategories.slice(0, 16).map((cat, i) => (
              <Link
                key={cat.id}
                to={`/search/results?q=${encodeURIComponent(cat.title)}`}
                className="group relative flex min-h-[5.25rem] items-end overflow-hidden rounded-lg border border-line bg-surface p-3 shadow-panel transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-accent/50"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full opacity-25 blur-xl transition-opacity group-hover:opacity-50"
                  style={{
                    background: ["rgb(var(--accent))", "#0f9d8a", "#b7791f", "#c2415b"][i % 4],
                  }}
                />
                <span className="relative text-sm font-semibold text-ink">{cat.title}</span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState icon={<SearchIcon className="h-5 w-5" />} title="Nothing to browse" hint="Type a song or artist name above to search the catalogue." />
        )}
      </Section>

      {feed && feed.trendingSongs.length > 0 && (
        <Section title="Trending">
          <RowCards>
            {feed.trendingSongs.slice(0, 5).map((track) => (
              <AlbumCard
                key={track.id}
                to={`/search/results?q=${encodeURIComponent(`${track.title} ${track.artistName}`)}`}
                title={track.title}
                subtitle={track.artistName}
                imageUrl={track.imageUrl}
              />
            ))}
          </RowCards>
        </Section>
      )}
    </Page>
  );
}
