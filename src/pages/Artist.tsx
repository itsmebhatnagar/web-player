import { BadgeCheck, Play, Radio } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlbumCard, RowCards } from "../components/AlbumCard";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, ErrorState, RowSkeleton, Skeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import type { Artist as ArtistType } from "../types";

export function Artist() {
  const { id } = useParams();
  const { playQueue } = usePlayer();
  const [artist, setArtist] = useState<ArtistType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    api
      .getArtist(id)
      .then(setArtist)
      .catch((err) => setError(err instanceof Error ? err.message : "Artist not found"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading) {
    return (
      <Page>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end" role="status" aria-label="Loading artist">
          <Skeleton className="h-40 w-40 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
        <div className="mt-8">
          <RowSkeleton rows={6} />
        </div>
      </Page>
    );
  }

  if (error || !artist) {
    return (
      <Page>
        <ErrorState message={error || "Artist not found"} onRetry={load} />
      </Page>
    );
  }

  const followers = artist.followerCount ?? artist.fanCount ?? 0;

  return (
    <Page>
      <header className="mb-7 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone="blue"
          variant={2}
          imageUrl={artist.imageUrl}
          alt={artist.name}
          className="h-40 w-40 shrink-0 rounded-full shadow-float sm:h-48 sm:w-48"
          rounded="rounded-full"
        />
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 break-words text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {artist.name}
            {artist.isVerified && <BadgeCheck className="h-6 w-6 shrink-0 text-accent" aria-label="Verified artist" />}
          </h1>
          {followers > 0 && (
            <p className="mt-2 text-sm text-muted">
              <span className="mono-data font-medium text-ink">{followers.toLocaleString("en-IN")}</span> listeners
              {artist.subtitle ? ` · ${artist.subtitle}` : ""}
            </p>
          )}
          {artist.bio && <p className="mt-2 max-w-prose text-sm text-muted line-clamp-3">{artist.bio}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-primary"
              disabled={artist.topTracks.length === 0}
              onClick={() => void playQueue(artist.topTracks)}
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play top tracks
            </button>
            <Link to={`/radio/${artist.id}`} className="btn-secondary">
              <Radio className="h-3.5 w-3.5" /> Artist radio
            </Link>
          </div>
        </div>
      </header>

      <Section title="Popular">
        {artist.topTracks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-sm text-muted">No top tracks available for this artist.</p>
        ) : (
          <div className="panel p-2 sm:p-3">
            {artist.topTracks.map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} queue={artist.topTracks} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Albums">
        {artist.albums.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-sm text-muted">No albums listed for this artist yet.</p>
        ) : (
          <RowCards>
            {artist.albums.map((album) => (
              <AlbumCard
                key={album.id}
                to={`/album/${album.id}`}
                title={album.title}
                subtitle={album.year ? `${album.year} · Album` : "Album"}
                imageUrl={album.imageUrl}
              />
            ))}
          </RowCards>
        )}
      </Section>
      {artist.albums.length === 0 && <CardGridSkeleton count={0} />}
    </Page>
  );
}
