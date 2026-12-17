import { Play, Shuffle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { ErrorState, RowSkeleton, Skeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Album } from "../types";

export function AlbumPage() {
  const { id } = useParams();
  const { playQueue, shuffle, toggleShuffle } = usePlayer();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getAlbum(id)
      .then(setAlbum)
      .catch((err) => setError(err instanceof Error ? err.message : "Album not found"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading) {
    return (
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end" role="status" aria-label="Loading album">
          <Skeleton className="h-44 w-44 shrink-0 rounded-xl sm:h-52 sm:w-52" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <div className="mt-8">
          <RowSkeleton rows={8} />
        </div>
      </Page>
    );
  }

  if (error || !album) {
    return (
      <Page>
        <ErrorState message={error || "Album not found"} onRetry={load} />
      </Page>
    );
  }

  const tone = toneFromKey(album.id || album.title);
  const runtime = album.tracks.reduce((sum, t) => sum + (t.duration || 0), 0);

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={album.imageUrl}
          alt={album.title}
          className="h-44 w-44 shrink-0 shadow-float sm:h-52 sm:w-52"
          rounded="rounded-xl"
        />
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {album.title}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {album.artistId ? (
              <Link to={`/artist/${album.artistId}`} className="font-medium text-ink hover:underline">
                {album.artistName}
              </Link>
            ) : (
              album.artistName
            )}
            {" "}· <span className="mono-data">{album.tracks.length}</span> tracks ·{" "}
            <span className="mono-data">{formatTime(runtime)}</span>
            {album.language ? ` · ${album.language}` : ""}
          </p>
          {album.description && (
            <p className="mt-2 max-w-prose text-sm text-muted line-clamp-3">{album.description}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary" disabled={album.tracks.length === 0} onClick={() => void playQueue(album.tracks)}>
              <Play className="h-3.5 w-3.5 fill-current" /> Play album
            </button>
            <button
              type="button"
              className={`btn-secondary ${shuffle ? "border-accent text-accent-ink" : ""}`}
              disabled={album.tracks.length === 0}
              aria-pressed={shuffle}
              onClick={() => {
                if (!shuffle) toggleShuffle();
                void playQueue(album.tracks);
              }}
            >
              <Shuffle className="h-3.5 w-3.5" /> Shuffle
            </button>
          </div>
        </div>
      </header>

      <div className="panel p-2 sm:p-3">
        <div className="hidden grid-cols-[24px_minmax(0,2fr)_minmax(0,1.4fr)_auto] gap-3 border-b border-line px-3 pb-2 text-2xs font-bold uppercase tracking-[0.1em] text-faint md:grid">
          <span>#</span>
          <span>Title</span>
          <span>Album</span>
          <span className="pr-24 text-right">Time</span>
        </div>
        {album.tracks.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted">This album has no playable tracks in the catalogue right now.</p>
        ) : (
          album.tracks.map((track, i) => (
            <TrackRow key={track.id} track={track} index={i + 1} queue={album.tracks} />
          ))
        )}
      </div>
    </Page>
  );
}
