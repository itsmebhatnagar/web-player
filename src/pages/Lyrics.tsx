import { Mic2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page } from "../components/Page";
import { EmptyState, ErrorState, Skeleton } from "../components/States";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";

export function Lyrics() {
  const { current, isPlaying, toggle } = usePlayer();
  const [lines, setLines] = useState<string[]>([]);
  const [snippet, setSnippet] = useState<string | null>(null);
  const [copyright, setCopyright] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!current || current.type === "episode") {
      setLines([]);
      setSnippet(null);
      return;
    }
    setLoading(true);
    setError(null);
    setLines([]);
    api
      .getSongLyrics(current.id)
      .then((res) => {
        setLines(res.lines ?? []);
        setSnippet(res.snippet ?? null);
        setCopyright(res.copyright);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Lyrics are not available for this track");
        setSnippet(current.lyricsSnippet ?? null);
      })
      .finally(() => setLoading(false));
  }, [current]);

  useEffect(load, [load]);

  if (!current) {
    return (
      <Page>
        <header className="mb-7">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Lyrics</h1>
        </header>
        <EmptyState
          icon={<Mic2 className="h-5 w-5" />}
          title="No track playing"
          hint="Start a song and its full lyrics appear here in sync with the player bar."
          action={
            <Link to="/" className="btn-primary">
              Find a song
            </Link>
          }
        />
      </Page>
    );
  }

  if (current.type === "episode") {
    return (
      <Page>
        <header className="mb-7">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{current.title}</h1>
        </header>
        <EmptyState
          icon={<Mic2 className="h-5 w-5" />}
          title="Episodes don’t have lyrics"
          hint="Play a song from a Daily Mix or album to see its lyrics."
        />
      </Page>
    );
  }

  return (
    <Page className="max-w-3xl">
      <header className="mb-6">
        <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{current.title}</h1>
        <p className="mt-1.5 text-sm text-muted">
          {current.artistName}
          {current.albumTitle ? ` · ${current.albumTitle}` : ""}
        </p>
        <div className="mt-3">
          <button type="button" className="btn-secondary px-3 text-2xs" onClick={toggle}>
            {isPlaying ? "Pause playback" : "Resume playback"}
          </button>
        </div>
      </header>

      <div className="panel p-5 sm:p-8">
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading lyrics">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className={`h-4 ${i % 3 === 2 ? "w-1/2" : i % 2 ? "w-3/4" : "w-5/6"}`} />
            ))}
          </div>
        ) : lines.length > 0 ? (
          <>
            <div className="space-y-3 text-base leading-relaxed text-ink">
              {lines.map((line, i) =>
                line.trim() === "" ? (
                  <div key={i} className="h-2" aria-hidden />
                ) : (
                  <p key={i}>{line.replace(/<[^>]+>/g, "")}</p>
                ),
              )}
            </div>
            {copyright && <p className="mt-8 border-t border-line pt-4 text-2xs text-faint">{copyright}</p>}
          </>
        ) : error ? (
          <>
            {snippet && <p className="text-base italic leading-relaxed text-muted">“{snippet}”</p>}
            <div className={snippet ? "mt-5" : ""}>
              <ErrorState message={error} onRetry={load} />
            </div>
          </>
        ) : snippet ? (
          <p className="text-base italic leading-relaxed text-muted">“{snippet}”</p>
        ) : (
          <p className="text-sm text-muted">No lyrics are published for this track yet.</p>
        )}
      </div>
    </Page>
  );
}
