import { Loader2, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Episode, Podcast, Track } from "../types";

export function PodcastPage() {
  const { id } = useParams();
  const { current, isPlaying, playQueue, toggle } = usePlayer();
  const [podcast, setPodcast] = useState<Podcast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getPodcast(id)
      .then(setPodcast)
      .catch((err) => setError(err instanceof Error ? err.message : "Show not found"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading podcast episodes...
      </Page>
    );
  }

  if (error || !podcast) return <Page>{error || "Show not found."}</Page>;

  const toTrack = (ep: Episode): Track => ({
    id: ep.id,
    title: ep.title,
    artistId: "",
    artistName: podcast.publisher,
    albumId: "",
    albumTitle: podcast.title,
    duration: ep.duration,
    imageUrl: ep.imageUrl || podcast.imageUrl,
    streamUrl: ep.streamUrl,
    type: "episode",
  });

  const episodeTracks = podcast.episodes.map(toTrack);
  const tone = toneFromKey(podcast.id);

  return (
    <Page>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={podcast.imageUrl}
          alt={podcast.title}
          className="h-44 w-44 shrink-0 shadow-glow"
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Podcast</p>
          <h1 className="text-4xl font-extrabold">{podcast.title}</h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">{podcast.description}</p>
          <p className="mt-1 text-sm text-zinc-500">{podcast.publisher}</p>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {podcast.episodes.length === 0 ? (
          <p className="text-sm text-zinc-500">No episodes available for this show.</p>
        ) : (
          podcast.episodes.map((e) => {
            const active = current?.id === e.id;
            return (
              <div key={e.id} className="rounded-2xl bg-ink-800/70 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    {e.date && <div className="text-xs text-zinc-500">{e.date}</div>}
                    <h3 className={`mt-1 font-semibold ${active ? "text-pulse-400" : ""}`}>{e.title}</h3>
                    {e.description && <p className="mt-1 text-sm text-zinc-400">{e.description}</p>}
                    <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
                      <button
                        type="button"
                        onClick={() => {
                          if (active) toggle();
                          else void playQueue(episodeTracks, e.id);
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full bg-white text-ink-950"
                        aria-label={active && isPlaying ? `Pause ${e.title}` : `Play ${e.title}`}
                      >
                        {active && isPlaying ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current pl-0.5" />
                        )}
                      </button>
                      {formatTime(e.duration)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Page>
  );
}
