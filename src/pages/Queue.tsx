import { ListMusic, Play, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { EmptyState, Spinner } from "../components/States";
import { usePlayer } from "../context/PlayerContext";
import { formatTime, toneFromKey } from "../lib/format";

export function Queue() {
  const {
    current,
    queue,
    isPlaying,
    playQueue,
    removeFromQueue,
    clearQueue,
    toggle,
    recommendations,
    recommendationsLoading,
    recommendationsError,
    refreshRecommendations,
  } = usePlayer();
  const currentTrack = current ?? null;
  const rest = queue.filter((t) => t.id !== currentTrack?.id);
  const totalTime = rest.reduce((sum, t) => sum + (t.duration || 0), 0);

  if (!currentTrack && queue.length === 0) {
    const mix = recommendations?.sections.find((s) => s.tracks.length > 0) ?? null;
    return (
      <Page>
        <header className="mb-7">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Queue</h1>
        </header>
        <EmptyState
          icon={<ListMusic className="h-5 w-5" />}
          title="Nothing in the queue"
          hint={
            recommendationsError && !recommendations
              ? recommendationsError
              : "Play an album or playlist and the tracks line up here."
          }
          action={
            recommendationsError && !recommendations ? (
              <button type="button" className="btn-secondary" onClick={() => void refreshRecommendations(true)}>
                Try again
              </button>
            ) : mix ? (
              <button
                type="button"
                className="btn-primary"
                aria-label={`Play ${mix.title} — start listening`}
                onClick={() => void playQueue(mix.tracks, mix.tracks[0].id)}
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Start listening
              </button>
            ) : recommendationsLoading ? (
              <span className="inline-flex items-center gap-2 text-sm text-muted" role="status">
                <Spinner /> Finding something to play…
              </span>
            ) : (
              <Link to="/" className="btn-primary">
                <Play className="h-3.5 w-3.5 fill-current" /> Find music
              </Link>
            )
          }
        />
      </Page>
    );
  }

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Up next</h1>
          <p className="mt-2 text-sm text-muted">
            <span className="mono-data">{rest.length}</span> upcoming ·{" "}
            <span className="mono-data">{formatTime(totalTime)}</span>
          </p>
        </div>
        {rest.length > 0 && (
          <button type="button" className="btn-secondary" onClick={clearQueue}>
            <Trash2 className="h-3.5 w-3.5" /> Clear queue
          </button>
        )}
      </header>

      {currentTrack && (
        <section className="panel mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center" aria-label="Now playing">
          <CoverArt
            tone={toneFromKey(currentTrack.id || currentTrack.title).tone}
            variant={toneFromKey(currentTrack.id || currentTrack.title).variant}
            imageUrl={currentTrack.imageUrl}
            alt={currentTrack.title}
            className="h-28 w-28 shrink-0 shadow-panel sm:h-32 sm:w-32"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-bold tracking-tight text-ink">{currentTrack.title}</p>
            <p className="truncate text-sm text-muted">{currentTrack.artistName}</p>
            <div className="mt-3 flex items-center gap-2">
              <button type="button" className="btn-primary px-3 text-2xs" onClick={toggle}>
                {isPlaying ? "Pause" : "Resume"}
              </button>
              <Link to="/lyrics" className="btn-secondary px-3 text-2xs">
                Lyrics
              </Link>
            </div>
          </div>
        </section>
      )}

      {rest.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
          That’s the last track. Add more with “Add to queue” from any track’s ⋯ menu.
        </p>
      ) : (
        <ol className="panel divide-y divide-line p-1.5">
          {rest.map((track, i) => {
            const tone = toneFromKey(track.id || track.title);
            return (
              <li key={track.id} className="group flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-raised/70">
                <span className="mono-data w-6 text-right text-2xs text-faint">{i + 1}</span>
                <CoverArt
                  tone={tone.tone}
                  variant={tone.variant}
                  imageUrl={track.imageUrl}
                  alt=""
                  className="h-10 w-10 shrink-0"
                  rounded="rounded-md"
                />
                <button type="button" onClick={() => void playQueue(queue, track.id)} className="min-w-0 flex-1 text-left">
                  <span className="block break-words leading-snug text-sm font-medium text-ink group-hover:text-accent-ink">
                    {track.title}
                  </span>
                  <span className="block break-words leading-snug text-xs text-faint">{track.artistName}</span>
                </button>
                <span className="mono-data hidden w-12 text-right text-2xs text-muted sm:block">
                  {formatTime(track.duration)}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromQueue(track.id)}
                  className="icon-btn h-8 min-h-8 w-8 min-w-8 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={`Remove ${track.title} from queue`}
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Page>
  );
}
