import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";

export function Queue() {
  const { current, queue, clearQueue } = usePlayer();
  const next = queue.filter((t) => t.id !== current?.id);

  return (
    <Page>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Play queue</h1>
        {next.length > 0 && (
          <button
            type="button"
            onClick={clearQueue}
            className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-zinc-300 hover:bg-white/15"
          >
            Clear upcoming
          </button>
        )}
      </div>

      {!current && queue.length === 0 && (
        <p className="mt-6 text-sm text-zinc-500">Your queue is empty.</p>
      )}

      {current && (
        <div className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">Now playing</h2>
          <TrackRow track={current} queue={queue} />
        </div>
      )}

      {next.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">Next up</h2>
          {next.map((t, i) => (
            <TrackRow key={t.id} track={t} index={i + 1} queue={queue} />
          ))}
        </div>
      )}
    </Page>
  );
}
