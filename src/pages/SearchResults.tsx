import { Loader2, Search as SearchIcon } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";
import type { SearchResultsPayload } from "../types";

export function SearchResults() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get("q") ?? "";
  const [value, setValue] = useState(q);
  const [results, setResults] = useState<SearchResultsPayload>({
    tracks: [],
    albums: [],
    artists: [],
    playlists: [],
    podcasts: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(q);
    if (!q.trim()) {
      setResults({ tracks: [], albums: [], artists: [], playlists: [], podcasts: [] });
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .search(q)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Search failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) navigate(`/search/results?q=${encodeURIComponent(trimmed)}`);
  };

  const topTrack = results.tracks[0];
  const topAlbum = results.albums[0];
  const hasAnyResults =
    results.tracks.length > 0 ||
    results.albums.length > 0 ||
    results.artists.length > 0 ||
    results.playlists.length > 0 ||
    results.podcasts.length > 0;

  return (
    <Page>
      <form onSubmit={onSubmit} className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search songs, albums, artists, playlists"
          className="w-full rounded-full bg-ink-800 py-3 pl-11 pr-4 text-sm outline-none ring-1 ring-white/5 focus:ring-pulse-500"
        />
      </form>

      <h1 className="mt-6 text-2xl font-extrabold">Search results</h1>
      <p className="text-sm text-zinc-500">
        {q ? `Showing JioSaavn matches for “${q}”` : "Enter a query to search JioSaavn"}
      </p>

      {loading && (
        <div className="mt-10 flex items-center text-sm text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-pulse-400" />
          Searching JioSaavn...
        </div>
      )}

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {!loading && !error && q && !hasAnyResults && (
        <p className="mt-8 text-sm text-zinc-400">No matches found for “{q}”. Try another search term.</p>
      )}

      {!loading && (topTrack || topAlbum) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
          {topTrack ? (
            <Link
              to={topTrack.albumId ? `/album/${topTrack.albumId}` : `/artist/${topTrack.artistId}`}
              className="rounded-2xl bg-ink-800 p-4 transition hover:bg-ink-700"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Top result</p>
              <CoverArt
                tone={toneFromKey(topTrack.id).tone}
                variant={toneFromKey(topTrack.id).variant}
                imageUrl={topTrack.imageUrl}
                alt={topTrack.title}
                className="mt-3 aspect-square w-40"
              />
              <div className="mt-3 truncate text-xl font-bold">{topTrack.title}</div>
              <div className="truncate text-sm text-zinc-500">{topTrack.artistName}</div>
            </Link>
          ) : (
            topAlbum && (
              <Link
                to={`/album/${topAlbum.id}`}
                className="rounded-2xl bg-ink-800 p-4 transition hover:bg-ink-700"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Top result</p>
                <CoverArt
                  tone={toneFromKey(topAlbum.id).tone}
                  variant={toneFromKey(topAlbum.id).variant}
                  imageUrl={topAlbum.imageUrl}
                  alt={topAlbum.title}
                  className="mt-3 aspect-square w-40"
                />
                <div className="mt-3 truncate text-xl font-bold">{topAlbum.title}</div>
                <div className="truncate text-sm text-zinc-500">{topAlbum.artistName}</div>
              </Link>
            )
          )}

          {results.tracks.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-zinc-400">Songs</h2>
              {results.tracks.slice(0, 6).map((t, i) => (
                <TrackRow key={t.id} track={t} index={i + 1} queue={results.tracks} />
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && results.albums.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Albums</h2>
          <RowCards>
            {results.albums.map((a) => (
              <AlbumCard
                key={a.id}
                to={`/album/${a.id}`}
                title={a.title}
                subtitle={a.artistName}
                imageUrl={a.imageUrl}
              />
            ))}
          </RowCards>
        </div>
      )}

      {!loading && results.artists.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Artists</h2>
          <RowCards>
            {results.artists.map((a) => (
              <AlbumCard
                key={a.id}
                to={`/artist/${a.id}`}
                title={a.name}
                subtitle="Artist"
                imageUrl={a.imageUrl}
              />
            ))}
          </RowCards>
        </div>
      )}

      {!loading && results.playlists.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Playlists</h2>
          <RowCards>
            {results.playlists.map((p) => (
              <AlbumCard
                key={p.id}
                to={`/playlist/${p.id}`}
                title={p.title}
                subtitle={p.owner}
                imageUrl={p.imageUrl}
              />
            ))}
          </RowCards>
        </div>
      )}

      {!loading && results.podcasts.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Podcasts</h2>
          <RowCards>
            {results.podcasts.map((p) => (
              <AlbumCard
                key={p.id}
                to={`/podcast/${p.token || p.id}`}
                title={p.title}
                subtitle={p.publisher}
                imageUrl={p.imageUrl}
              />
            ))}
          </RowCards>
        </div>
      )}
    </Page>
  );
}
