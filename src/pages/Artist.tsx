import { Loader2, Play, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatCount, toneFromKey } from "../lib/format";
import type { Artist as ArtistModel } from "../types";

export function Artist() {
  const { id } = useParams();
  const { playQueue } = usePlayer();
  const [artist, setArtist] = useState<ArtistModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getArtist(id)
      .then(setArtist)
      .catch((err) => setError(err instanceof Error ? err.message : "Artist not found"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading artist...
      </Page>
    );
  }

  if (error || !artist) return <Page>{error || "Artist not found."}</Page>;

  const tone = toneFromKey(artist.id);
  const fans = formatCount(artist.followerCount || artist.fanCount);

  return (
    <div>
      <div className="relative h-72 overflow-hidden">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={artist.imageUrl}
          alt={artist.name}
          className="absolute inset-0 h-full w-full"
          rounded="rounded-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-end p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-300">Artist</p>
          <h1 className="text-5xl font-extrabold md:text-6xl">{artist.name}</h1>
          {fans && <p className="mt-2 text-sm text-zinc-300">{fans} followers</p>}
        </div>
      </div>
      <Page className="pt-4">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => void playQueue(artist.topTracks)}
            disabled={artist.topTracks.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" /> Play
          </button>
          <Link
            to={`/radio/${artist.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm hover:bg-white/15"
          >
            <Radio className="h-4 w-4" /> Radio
          </Link>
        </div>

        {artist.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-sm text-zinc-400">{artist.bio}</p>}

        {artist.topTracks.length > 0 && (
          <>
            <h2 className="mb-3 mt-8 text-lg font-bold">Popular</h2>
            {artist.topTracks.map((t, i) => (
              <TrackRow key={t.id} track={t} index={i + 1} queue={artist.topTracks} />
            ))}
          </>
        )}

        {artist.albums.length > 0 && (
          <>
            <h2 className="mb-3 mt-8 text-lg font-bold">Discography</h2>
            <RowCards>
              {artist.albums.map((a) => (
                <AlbumCard
                  key={a.id}
                  to={`/album/${a.id}`}
                  title={a.title}
                  subtitle={a.year ? String(a.year) : artist.name}
                  imageUrl={a.imageUrl}
                />
              ))}
            </RowCards>
          </>
        )}
      </Page>
    </div>
  );
}
