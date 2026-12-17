import { Play, Search as SearchIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, EmptyState, ErrorState, RowSkeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import type { SearchResultsPayload } from "../types";

export function SearchResults() {
  const [params] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const { playQueue } = usePlayer();
  const [results, setResults] = useState<SearchResultsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!query) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .search(query, 20)
      .then(setResults)
      .catch((err) => setError(err instanceof Error ? err.message : "Search failed"))
      .finally(() => setLoading(false));
  }, [query]);

  useEffect(load, [load]);

  const topArtist = results?.artists[0];
  const hasAny =
    results &&
    (results.tracks.length > 0 ||
      results.albums.length > 0 ||
      results.artists.length > 0 ||
      results.playlists.length > 0 ||
      results.podcasts.length > 0);

  return (
    <Page>
      <header className="mb-7">
        <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          {query ? `“${query}”` : "Search the catalogue"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {query ? "Refine your search in the bar above." : "Use the search bar above to look something up."}
        </p>
      </header>

      {!query ? (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title="Type something to search"
          hint="Songs, albums, artists, playlists and podcasts all appear here."
        />
      ) : loading ? (
        <div className="space-y-6" role="status" aria-label="Searching">
          <RowSkeleton rows={5} />
          <CardGridSkeleton count={5} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !hasAny || !results ? (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title={`No matches for “${query}”`}
          hint="Check the spelling, try a shorter phrase, or search by artist name."
          action={
            <Link to="/search" className="btn-secondary">
              Browse categories
            </Link>
          }
        />
      ) : (
        <>
          {(topArtist || results.tracks.length > 0) && (
            <section className="mb-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              {topArtist && (
                <Link to={`/artist/${topArtist.id}`} className="panel group flex items-center gap-4 p-4 transition-colors hover:border-accent/60">
                  <CoverArt
                    tone="blue"
                    variant={2}
                    imageUrl={topArtist.imageUrl}
                    alt={topArtist.name}
                    className="h-20 w-20 shrink-0"
                    rounded="rounded-full"
                  />
                  <div className="min-w-0">
                    <p className="mt-1 break-words text-lg font-bold leading-snug text-ink">{topArtist.name}</p>
                    <p className="text-xs text-muted">
                      Artist{topArtist.followerCount ? ` · ${topArtist.followerCount.toLocaleString("en-IN")} followers` : ""}
                    </p>
                  </div>
                </Link>
              )}
              {results.tracks.length > 0 && (
                <div className="panel flex flex-col justify-between gap-3 p-4">
                  <div className="space-y-1">
                    {results.tracks.slice(0, 2).map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => void playQueue(results.tracks, track.id)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-raised"
                      >
                        <CoverArt
                          tone="teal"
                          variant={3}
                          imageUrl={track.imageUrl}
                          alt=""
                          className="h-10 w-10 shrink-0"
                          rounded="rounded-md"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-sm font-medium leading-snug text-ink">{track.title}</span>
                          <span className="block break-words text-xs leading-snug text-faint">{track.artistName}</span>
                        </span>
                        <Play className="h-4 w-4 shrink-0 fill-accent text-accent" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {results.tracks.length > 0 && (
            <Section title="Songs">
              <div className="panel p-2 sm:p-3">
                {results.tracks.map((track, i) => (
                  <TrackRow key={track.id} track={track} index={i + 1} queue={results.tracks} />
                ))}
              </div>
            </Section>
          )}

          {results.artists.length > 0 && (
            <Section title="Artists">
              <RowCards>
                {results.artists.filter((a) => a.id).slice(0, 10).map((artist) => (
                  <AlbumCard
                    key={artist.id}
                    to={`/artist/${artist.id}`}
                    title={artist.name}
                    subtitle={artist.subtitle || "Artist"}
                    imageUrl={artist.imageUrl}
                  />
                ))}
              </RowCards>
            </Section>
          )}

          {results.albums.length > 0 && (
            <Section title="Albums">
              <RowCards>
                {results.albums.slice(0, 10).map((album) => (
                  <AlbumCard
                    key={album.id}
                    to={`/album/${album.id}`}
                    title={album.title}
                    subtitle={album.artistName}
                    imageUrl={album.imageUrl}
                  />
                ))}
              </RowCards>
            </Section>
          )}

          {results.playlists.length > 0 && (
            <Section title="Playlists">
              <RowCards>
                {results.playlists.slice(0, 10).map((pl) => (
                  <AlbumCard
                    key={pl.id}
                    to={`/playlist/${pl.id}`}
                    title={pl.title}
                    subtitle={pl.owner}
                    imageUrl={pl.imageUrl}
                  />
                ))}
              </RowCards>
            </Section>
          )}

          {results.podcasts.length > 0 && (
            <Section title="Podcasts">
              <RowCards>
                {results.podcasts.slice(0, 10).map((pod) => (
                  <AlbumCard
                    key={pod.id}
                    to={`/podcast/${pod.id}`}
                    title={pod.title}
                    subtitle={pod.publisher}
                    imageUrl={pod.imageUrl}
                  />
                ))}
              </RowCards>
            </Section>
          )}
        </>
      )}
    </Page>
  );
}
