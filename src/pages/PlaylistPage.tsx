import { ListMusic, Play, Shuffle, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { ErrorState, RowSkeleton, Skeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Playlist } from "../types";

export function PlaylistPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    playlists: userPlaylists,
    playQueue,
    shuffle,
    toggleShuffle,
    deletePlaylist,
    removeTrackFromPlaylist,
  } = usePlayer();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const userPlaylist = userPlaylists.find((p) => p.id === id);
  const isUserOwned = Boolean(userPlaylist?.isUserOwned);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getPlaylist(id)
      .then((pl) => {
        // Prefer the live user-owned copy so edits show immediately.
        setPlaylist(userPlaylist ?? pl);
      })
      .catch((err) => {
        if (userPlaylist) {
          setPlaylist(userPlaylist);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : "Playlist not found");
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (userPlaylist) {
      setPlaylist(userPlaylist);
      setLoading(false);
      setError(null);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, userPlaylist?.tracks.length, userPlaylist?.title]);

  if (loading) {
    return (
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end" role="status" aria-label="Loading playlist">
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

  if (error || !playlist) {
    return (
      <Page>
        <ErrorState message={error || "Playlist not found"} onRetry={load} />
      </Page>
    );
  }

  const tone = toneFromKey(playlist.id || playlist.title);
  const tracks = playlist.tracks ?? [];
  const runtime = tracks.reduce((sum, t) => sum + (t.duration || 0), 0);

  const handleDelete = async () => {
    if (!id) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await deletePlaylist(id);
    navigate("/library");
  };

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={playlist.imageUrl}
          alt={playlist.title}
          className="h-44 w-44 shrink-0 shadow-float sm:h-52 sm:w-52"
          rounded="rounded-xl"
        />
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {playlist.title}
          </h1>
          {playlist.description && <p className="mt-2 max-w-prose text-sm text-muted">{playlist.description}</p>}
          <p className="mt-2 text-sm text-muted">
            <span className="font-medium text-ink">{playlist.owner}</span> ·{" "}
            <span className="mono-data">{tracks.length}</span> tracks
            {runtime > 0 && (
              <>
                {" "}· <span className="mono-data">{formatTime(runtime)}</span>
              </>
            )}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary" disabled={tracks.length === 0} onClick={() => void playQueue(tracks)}>
              <Play className="h-3.5 w-3.5 fill-current" /> Play
            </button>
            <button
              type="button"
              className={`btn-secondary ${shuffle ? "border-accent text-accent-ink" : ""}`}
              disabled={tracks.length === 0}
              aria-pressed={shuffle}
              onClick={() => {
                if (!shuffle) toggleShuffle();
                void playQueue(tracks);
              }}
            >
              <Shuffle className="h-3.5 w-3.5" /> Shuffle
            </button>
            {isUserOwned && (
              <button type="button" className="btn-danger" onClick={() => void handleDelete()}>
                <Trash2 className="h-3.5 w-3.5" /> {confirmDelete ? "Tap again to delete" : "Delete playlist"}
              </button>
            )}
            {confirmDelete && (
              <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </header>

      {tracks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-raised text-muted" aria-hidden>
            <ListMusic className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-ink">This playlist is empty</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              Open any song’s ⋯ menu and choose this playlist to add it here.
            </p>
          </div>
          <Link to="/search" className="btn-secondary">
            Find music to add
          </Link>
        </div>
      ) : (
        <div className="panel p-2 sm:p-3">
          <div className="hidden grid-cols-[24px_minmax(0,2fr)_minmax(0,1.4fr)_auto] gap-3 border-b border-line px-3 pb-2 text-2xs font-bold uppercase tracking-[0.08em] text-faint md:grid">
            <span>#</span>
            <span>Title</span>
            <span>Album</span>
            <span className="pr-24 text-right">Time</span>
          </div>
          {tracks.map((track, i) => (
            <TrackRow
              key={track.id}
              track={track}
              index={i + 1}
              queue={tracks}
              onRemoveFromPlaylist={
                isUserOwned && id ? (trackId) => void removeTrackFromPlaylist(id, trackId) : undefined
              }
            />
          ))}
        </div>
      )}
    </Page>
  );
}
