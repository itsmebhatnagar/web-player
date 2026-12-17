import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CoverArt } from "../components/CoverArt";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";

export function Lyrics() {
  const { current } = usePlayer();
  const [lines, setLines] = useState<string[]>([]);
  const [copyright, setCopyright] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!current || current.type === "episode") {
      setLines([]);
      setCopyright(undefined);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .getSongLyrics(current.id)
      .then((res) => {
        if (!cancelled) {
          setLines(res.lines);
          setCopyright(res.copyright);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLines(current.lyricsSnippet ? [current.lyricsSnippet] : []);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [current]);

  if (!current) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-8 text-sm text-zinc-500">
        Play a song to view live lyrics from JioSaavn.
      </div>
    );
  }

  const tone = toneFromKey(current.albumId || current.id);
  const displayLines =
    lines.length > 0
      ? lines
      : ["No lyrics available for this track on JioSaavn.", "Enjoy the music."];

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden min-h-[420px] lg:block">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={current.imageUrl}
          alt={current.title}
          className="absolute inset-0 h-full w-full"
          rounded="rounded-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950/30 via-ink-950/50 to-ink-950" />
      </div>
      <div className="flex flex-col justify-center px-8 py-16 md:px-16">
        <p className="text-sm text-zinc-400">
          {current.title} · {current.artistName}
        </p>
        {loading ? (
          <div className="mt-8 flex items-center text-sm text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-pulse-400" />
            Fetching lyrics...
          </div>
        ) : (
          <div className="mt-8 space-y-3 text-xl font-semibold leading-snug text-zinc-200 md:text-2xl">
            {displayLines.map((line, i) => (
              <p key={`${i}-${line}`} className="even:text-white odd:text-zinc-400">
                {line}
              </p>
            ))}
          </div>
        )}
        {copyright && <p className="mt-8 text-xs text-zinc-600">{copyright}</p>}
      </div>
    </div>
  );
}
