import { Loader2, Play, Radio as RadioIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";
import type { Track } from "../types";

export function Radio() {
  const { id } = useParams();
  const { playQueue } = usePlayer();
  const [title, setTitle] = useState("Radio Station");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getRadio(id)
      .then((res) => {
        setTitle(res.title);
        setImageUrl(res.imageUrl);
        setTracks(res.tracks);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load radio station"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Tuning radio station...
      </Page>
    );
  }

  if (error) return <Page>{error}</Page>;

  const tone = toneFromKey(id || title);

  return (
    <Page>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={imageUrl ?? tracks[0]?.imageUrl}
          alt={title}
          className="h-40 w-40 shrink-0 shadow-glow"
        />
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">
            <RadioIcon className="h-3.5 w-3.5" /> Radio
          </p>
          <h1 className="text-4xl font-extrabold">{title}</h1>
          <p className="mt-1 text-sm text-zinc-500">Live JioSaavn station generated from similar tracks.</p>
          <button
            type="button"
            onClick={() => void playQueue(tracks)}
            disabled={tracks.length === 0}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" /> Play station
          </button>
        </div>
      </div>

      <div className="mt-8">
        {tracks.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i + 1} queue={tracks} />
        ))}
      </div>
    </Page>
  );
}
