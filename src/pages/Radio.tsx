import { Play, Radio as RadioIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { ErrorState, RowSkeleton, Skeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";

interface RadioPayload {
  title: string;
  imageUrl?: string;
  tracks: import("../types").Track[];
}

export function Radio() {
  const { id } = useParams();
  const { playQueue } = usePlayer();
  const [radio, setRadio] = useState<RadioPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getRadio(id)
      .then(setRadio)
      .catch((err) => setError(err instanceof Error ? err.message : "Station not found"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading) {
    return (
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end" role="status" aria-label="Tuning station">
          <Skeleton className="h-44 w-44 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        </div>
        <div className="mt-8">
          <RowSkeleton rows={8} />
        </div>
      </Page>
    );
  }

  if (error || !radio) {
    return (
      <Page>
        <ErrorState message={error || "Station not found"} onRetry={load} />
      </Page>
    );
  }

  const tone = toneFromKey(radio.title || id || "radio");

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={radio.imageUrl}
          alt={radio.title}
          className="h-44 w-44 shrink-0 shadow-float sm:h-52 sm:w-52"
          rounded="rounded-xl"
        />
        <div className="min-w-0">
          <p className="eyebrow mb-1.5 flex items-center gap-1.5">
            <RadioIcon className="h-3.5 w-3.5 text-accent" /> Station radio
          </p>
          <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {radio.title}
          </h1>
          <p className="mt-2 max-w-prose text-sm text-muted">
            A non-stop stream shaped around this station: familiar hits first, then neighbours in the
            same lane. Skip anything that doesn’t land — the queue keeps flowing.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary" disabled={radio.tracks.length === 0} onClick={() => void playQueue(radio.tracks)}>
              <Play className="h-3.5 w-3.5 fill-current" /> Start station
            </button>
            <span className="mono-data text-xs text-faint">{radio.tracks.length} tracks queued</span>
          </div>
        </div>
      </header>

      {radio.tracks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
          This station has no tracks right now — try an artist radio instead.
        </p>
      ) : (
        <div className="panel p-2 sm:p-3">
          {radio.tracks.map((track, i) => (
            <TrackRow key={`${track.id}-${i}`} track={track} index={i + 1} queue={radio.tracks} />
          ))}
        </div>
      )}
    </Page>
  );
}
