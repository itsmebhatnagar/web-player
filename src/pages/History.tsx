import { History as HistoryIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Page } from "../components/Page";
import { EmptyState } from "../components/States";
import { usePlayer } from "../context/PlayerContext";
import { formatTime, toneFromKey } from "../lib/format";
import { CoverArt } from "../components/CoverArt";

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}

export function History() {
  const { history, clearHistory, playQueue, settings } = usePlayer();
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState(false);

  const tracks = history.map((h) => h.track);

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setBusy(true);
    try {
      await clearHistory();
      setConfirmClear(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Listening history</h1>
          <p className="mt-2 text-sm text-muted">
            {history.length} tracks remembered{settings.privateSession ? " · private session is on, new plays won’t be saved" : " · feeds your recommendations"}
          </p>
        </div>
        {history.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" className="btn-secondary" onClick={() => void playQueue(tracks)}>
              Play history
            </button>
            <button type="button" className="btn-danger" onClick={() => void handleClear()} disabled={busy}>
              <Trash2 className="h-3.5 w-3.5" /> {confirmClear ? "Tap again to clear" : "Clear"}
            </button>
            {confirmClear && (
              <button type="button" className="btn-ghost" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            )}
          </div>
        )}
      </header>

      {history.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="h-5 w-5" />}
          title="No listening history yet"
          hint="Every track you play is logged here (unless private session is on) and teaches the recommendation engine."
          action={
            <Link to="/" className="btn-primary">
              Start listening
            </Link>
          }
        />
      ) : (
        <ol className="panel divide-y divide-line p-1.5">
          {history.map((item) => {
            const tone = toneFromKey(item.track.id || item.track.title);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void playQueue(tracks, item.track.id)}
                  className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-raised/70"
                >
                  <CoverArt
                    tone={tone.tone}
                    variant={tone.variant}
                    imageUrl={item.track.imageUrl}
                    alt=""
                    className="h-10 w-10 shrink-0"
                    rounded="rounded-md"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words leading-snug text-sm font-medium text-ink group-hover:text-accent-ink">
                      {item.track.title}
                    </span>
                    <span className="block break-words leading-snug text-xs text-faint">{item.track.artistName}</span>
                  </span>
                  <span className="mono-data hidden w-24 text-right text-2xs text-faint sm:block">
                    {relativeTime(item.playedAt)}
                  </span>
                  <span className="mono-data w-10 text-right text-2xs text-muted">
                    {formatTime(item.track.duration)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Page>
  );
}
