import { Loader2, Play, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Album } from "../types";

export function AlbumPage() {
  const { id } = useParams();
  const { playQueue } = usePlayer();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getAlbum(id)
      .then(setAlbum)
      .catch((err) => setError(err instanceof Error ? err.message : "Album not found"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading album...
      </Page>
    );
  }

  if (error || !album) return <Page>{error || "Album not found."}</Page>;

  const total = album.tracks.reduce((s, t) => s + t.duration, 0);
  const tone = toneFromKey(album.id);

  return (
    <div>
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <CoverArt
            tone={tone.tone}
            variant={tone.variant}
            imageUrl={album.imageUrl}
            alt={album.title}
            className="h-48 w-48 shrink-0 shadow-glow"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Album</p>
            <h1 className="text-4xl font-extrabold md:text-5xl">{album.title}</h1>
            <p className="mt-2 text-sm text-zinc-400">
              {album.artistId ? (
                <Link to={`/artist/${album.artistId}`} className="hover:underline">
                  {album.artistName}
                </Link>
              ) : (
                album.artistName
              )}
              {album.year ? ` · ${album.year}` : ""}
              {` · ${album.tracks.length} songs · ${formatTime(total)}`}
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => void playQueue(album.tracks)}
                className="inline-flex items-center gap-2 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold text-white"
              >
                <Play className="h-4 w-4 fill-current" /> Play
              </button>
              <Link
                to={`/radio/${album.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm hover:bg-white/15"
              >
                <Radio className="h-4 w-4" /> Radio
              </Link>
            </div>
          </div>
        </div>
      </Page>
      <Page className="pt-0">
        {album.tracks.map((t, i) => (
          <TrackRow key={t.id} track={t} index={i + 1} showCover={false} queue={album.tracks} />
        ))}
      </Page>
    </div>
  );
}
