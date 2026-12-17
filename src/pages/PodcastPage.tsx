import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { EmptyState, ErrorState, RowSkeleton, Skeleton } from "../components/States";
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

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getPodcast(id)
      .then(setPodcast)
      .catch((err) => setError(err instanceof Error ? err.message : "Show not found"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading) {
    return (
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end" role="status" aria-label="Loading podcast">
          <Skeleton className="h-44 w-44 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <div className="mt-8">
          <RowSkeleton rows={6} />
        </div>
      </Page>
    );
  }

  if (error || !podcast) {
    return (
      <Page>
        <ErrorState message={error || "Show not found"} onRetry={load} />
      </Page>
    );
  }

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
      <header className="mb-7 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={podcast.imageUrl}
          alt={podcast.title}
          className="h-44 w-44 shrink-0 shadow-float sm:h-52 sm:w-52"
          rounded="rounded-xl"
        />
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {podcast.title}
          </h1>
          <p className="mt-2 text-sm text-muted">
            <span className="font-medium text-ink">{podcast.publisher}</span> ·{" "}
            <span className="mono-data">{podcast.episodes.length}</span> episodes
          </p>
          {podcast.description && (
            <p className="mt-2 max-w-prose text-sm text-muted line-clamp-3">{podcast.description}</p>
          )}
          <div className="mt-4">
            <button
              type="button"
              className="btn-primary"
              disabled={episodeTracks.length === 0}
              onClick={() => void playQueue(episodeTracks, episodeTracks[0]?.id)}
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play latest episode
            </button>
          </div>
        </div>
      </header>

      {episodeTracks.length === 0 ? (
        <EmptyState icon={<Play className="h-5 w-5" />} title="No episodes yet" hint="This show hasn’t published episodes to the catalogue." />
      ) : (
        <ol className="panel divide-y divide-line p-1.5">
          {podcast.episodes.map((ep, i) => {
            const track = episodeTracks[i];
            const active = current?.id === track.id;
            return (
              <li key={ep.id} className={`flex items-start gap-3 rounded-lg px-3 py-3 ${active ? "bg-accent-soft/70" : "hover:bg-raised/70"}`}>
                <button
                  type="button"
                  onClick={() => (active ? toggle() : void playQueue(episodeTracks, ep.id))}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-raised text-ink transition-colors hover:bg-accent-solid hover:text-on-accent"
                  aria-label={active && isPlaying ? `Pause ${ep.title}` : `Play ${ep.title}`}
                >
                  {active && isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${active ? "text-accent-ink" : "text-ink"}`}>{ep.title}</p>
                  <p className="mono-data mt-0.5 text-2xs text-faint">
                    {formatTime(ep.duration)}
                    {ep.date ? ` · ${new Date(ep.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                  </p>
                  {ep.description && <p className="mt-1.5 text-xs leading-relaxed text-muted line-clamp-2">{ep.description}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Page>
  );
}
