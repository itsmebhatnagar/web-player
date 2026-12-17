import { Heart, Play, Shuffle } from "lucide-react";
import { Link } from "react-router-dom";
import { Page } from "../components/Page";
import { EmptyState } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../lib/format";

export function LikedSongs() {
  const { likedTracks, playQueue, shuffle, toggleShuffle } = usePlayer();
  const total = likedTracks.reduce((sum, t) => sum + (t.duration || 0), 0);

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end">
        <div
          className="grid h-28 w-28 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-[#0f9d8a] shadow-float sm:h-36 sm:w-36"
          aria-hidden
        >
          <Heart className="h-12 w-12 fill-white text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Liked Songs</h1>
          <p className="mt-2 text-sm text-muted">
            <span className="mono-data font-medium text-ink">{likedTracks.length}</span> songs
            {total > 0 && (
              <>
                {" "}· <span className="mono-data">{Math.floor(total / 60)} min</span>
              </>
            )}{" "}
            · saved by you
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-primary"
              disabled={likedTracks.length === 0}
              onClick={() => void playQueue(likedTracks)}
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play
            </button>
            <button
              type="button"
              className={`btn-secondary ${shuffle ? "border-accent text-accent-ink" : ""}`}
              disabled={likedTracks.length === 0}
              onClick={() => {
                if (!shuffle) toggleShuffle();
                void playQueue(likedTracks);
              }}
              aria-pressed={shuffle}
            >
              <Shuffle className="h-3.5 w-3.5" /> Shuffle
            </button>
          </div>
        </div>
      </header>

      {likedTracks.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-5 w-5" />}
          title="Songs you like live here"
          hint="Tap the heart on any track — or press L while it plays — and it lands in this list."
          action={
            <Link to="/search" className="btn-primary">
              Find something to love
            </Link>
          }
        />
      ) : (
        <div className="panel p-2 sm:p-3">
          <div className="hidden grid-cols-[24px_minmax(0,2fr)_minmax(0,1.4fr)_auto] gap-3 border-b border-line px-3 pb-2 text-2xs font-bold uppercase tracking-[0.1em] text-faint md:grid">
            <span>#</span>
            <span>Title</span>
            <span>Album</span>
            <span className="pr-24 text-right">Time</span>
          </div>
          {likedTracks.map((track, i) => (
            <TrackRow key={track.id} track={track} index={i + 1} queue={likedTracks} />
          ))}
          <p className="px-3 pb-1 pt-3 text-2xs font-bold uppercase tracking-[0.1em] text-faint">
            Total runtime {formatTime(total)}
          </p>
        </div>
      )}
    </Page>
  );
}
