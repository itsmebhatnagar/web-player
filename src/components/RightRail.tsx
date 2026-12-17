import { ListMusic, Mic2, Play, X } from "lucide-react";
import { Link } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { toneFromKey } from "../lib/format";
import type { Track } from "../types";
import { CoverArt } from "./CoverArt";
import { RowSkeleton } from "./States";

function RailTrack({
  track,
  onPlay,
  onRemove,
}: {
  track: Track;
  onPlay: () => void;
  onRemove?: () => void;
}) {
  const tone = toneFromKey(track.id || track.title);
  return (
    <li className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-raised/70">
      <button
        type="button"
        onClick={onPlay}
        className="relative shrink-0 rounded-md focus-visible:outline-offset-2"
        aria-label={`Play ${track.title} by ${track.artistName}`}
      >
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={track.imageUrl}
          alt=""
          className="h-10 w-10"
          rounded="rounded-md"
        />
        <span className="absolute inset-0 grid place-items-center rounded-md bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <Play className="h-3.5 w-3.5 fill-white text-white" />
        </span>
      </button>
      <button type="button" onClick={onPlay} className="min-w-0 flex-1 text-left">
        <span className="block break-words text-sm font-medium leading-snug text-ink transition-colors group-hover:text-accent-ink">
          {track.title}
        </span>
        <span className="block break-words text-xs leading-snug text-faint">{track.artistName}</span>
      </button>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="icon-btn h-8 min-h-8 w-8 min-w-8 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
          aria-label={`Remove ${track.title} from queue`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </li>
  );
}

export function RightRail() {
  const {
    current,
    isPlaying,
    queue,
    recommendations,
    recommendationsLoading,
    playQueue,
    removeFromQueue,
  } = usePlayer();

  const nextUp = queue.filter((t) => t.id !== current?.id).slice(0, 6);
  const fallback = current ? toneFromKey(current.id || current.title) : null;
  const suggested = recommendations?.sections[0]?.tracks.slice(0, 6) ?? [];

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-line bg-surface" aria-label="Now playing and queue">
      <div className="flex items-center border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-ink">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isPlaying ? "animate-pulse bg-accent" : "bg-faint"}`}
            aria-hidden
          />
          Now playing
        </h2>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-5">
        {current && fallback ? (
          <>
            <CoverArt
              tone={fallback.tone}
              variant={fallback.variant}
              imageUrl={current.imageUrl}
              alt={current.title}
              className="aspect-square w-full shadow-panel"
              rounded="rounded-xl"
            />
            <div className="mt-4">
              <p className="break-words text-base font-semibold leading-snug text-ink">{current.title}</p>
              <p className="mt-0.5 break-words text-sm text-muted">{current.artistName}</p>

              <div className="mt-4 flex items-center gap-1">
                <Link
                  to="/lyrics"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
                >
                  <Mic2 className="h-3.5 w-3.5" /> Lyrics
                </Link>
                <Link
                  to="/queue"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
                >
                  <ListMusic className="h-3.5 w-3.5" /> Queue
                </Link>
              </div>
            </div>

            <section className="mt-6" aria-label="Up next">
              <div className="mb-1.5 flex items-center justify-between">
                <h3 className="text-2xs font-semibold uppercase tracking-[0.12em] text-muted">Up next</h3>
                {nextUp.length > 0 && (
                  <span className="mono-data text-2xs text-faint">{nextUp.length}</span>
                )}
              </div>
              {nextUp.length === 0 ? (
                <p className="py-2 text-xs text-muted">Queue is empty.</p>
              ) : (
                <ol className="-mx-1.5 space-y-0.5">
                  {nextUp.map((track) => (
                    <RailTrack
                      key={track.id}
                      track={track}
                      onPlay={() => void playQueue(queue, track.id)}
                      onRemove={() => removeFromQueue(track.id)}
                    />
                  ))}
                </ol>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center px-2 pt-4 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-raised text-muted" aria-hidden>
                <ListMusic className="h-5 w-5" />
              </div>
              <p className="mt-3.5 text-sm font-semibold text-ink">Nothing playing</p>
              <p className="mt-0.5 text-xs text-muted">Pick a track below to start listening.</p>
            </div>

            <section className="mt-7" aria-label="Suggested">
              <h3 className="mb-1.5 text-2xs font-semibold uppercase tracking-[0.12em] text-muted">Suggested</h3>
              {recommendationsLoading && suggested.length === 0 ? (
                <RowSkeleton rows={4} />
              ) : suggested.length === 0 ? (
                <p className="py-2 text-xs text-muted">Play something and suggestions will appear here.</p>
              ) : (
                <ol className="-mx-1.5 space-y-0.5">
                  {suggested.map((track) => (
                    <RailTrack
                      key={track.id}
                      track={track}
                      onPlay={() => void playQueue(suggested, track.id)}
                    />
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
