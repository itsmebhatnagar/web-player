import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import { toneFromKey } from "../lib/format";
import { CoverArt } from "./CoverArt";
import type { CoverTone, Track } from "../types";

export function AlbumCard({
  to,
  title,
  subtitle,
  imageUrl,
  tone,
  variant,
}: {
  to: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  tone?: CoverTone;
  variant?: number;
  reason?: string;}) {
  const fallback = toneFromKey(title || to);
  return (
    <Link
      to={to}
      className="group rounded-lg border border-transparent bg-surface p-3 transition-all duration-200 ease-out hover:border-line hover:bg-raised/60 hover:shadow-panel focus-visible:border-accent/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
    >
      <div className="relative">
        <CoverArt
          tone={tone ?? fallback.tone}
          variant={variant ?? fallback.variant}
          imageUrl={imageUrl}
          alt={title}
          className="aspect-square w-full"
        />
        <span
          className="absolute bottom-2 right-2 z-20 grid h-9 w-9 translate-y-1.5 place-items-center rounded-full bg-accent-solid text-on-accent opacity-0 shadow-float transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
          aria-hidden
        >
          <Play className="h-4 w-4 fill-current" />
        </span>
      </div>
      <div className="mt-3 break-words text-sm font-semibold leading-snug text-ink">{title}</div>
      <div className="mt-0.5 break-words text-xs leading-snug text-faint">{subtitle}</div>
    </Link>
  );
}

export function RowCards({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {children}
    </div>
  );
}

export function TrackCard({
  track,
  reason,
}: {
  track: Track;
  reason?: string;
}) {
  const fallback = toneFromKey(track.id || track.title);
  return (
    <AlbumCard
      to={`/album/${track.albumId}`}
      title={track.title}
      subtitle={track.artistName}
      imageUrl={track.imageUrl}
      tone={fallback.tone}
      variant={fallback.variant}
      reason={reason}
    />
  );
}
