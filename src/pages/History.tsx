import { Trash2 } from "lucide-react";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { formatPlayedAt } from "../lib/format";

export function History() {
  const { history, clearHistory } = usePlayer();
  const tracks = history.map((h) => h.track);

  return (
    <Page>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Listening history</h1>
          <p className="mt-1 text-sm text-zinc-500">What you’ve been playing lately.</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => void clearHistory()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs text-zinc-300 hover:bg-white/15"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <div className="mt-6 space-y-2">
        {history.length === 0 ? (
          <p className="text-sm text-zinc-500">No listening history yet. Play any track to record it here.</p>
        ) : (
          history.map((h) => (
            <div key={h.id}>
              <div className="px-3 text-[11px] uppercase tracking-wider text-zinc-600">
                {formatPlayedAt(h.playedAt)}
              </div>
              <TrackRow track={h.track} queue={tracks} />
            </div>
          ))
        )}
      </div>
    </Page>
  );
}
