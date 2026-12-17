import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import { toneFromKey } from "../lib/format";
import { CoverArt } from "./CoverArt";
import type { CoverTone } from "../types";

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
}) {
  const fallback = toneFromKey(title || to);
  return (
    <Link
      to={to}
      className="group rounded-2xl bg-ink-800/60 p-3 transition hover:bg-ink-700"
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
          className="absolute bottom-2 right-2 z-20 grid h-10 w-10 place-items-center rounded-full bg-pulse-500 text-white opacity-0 shadow-glow translate-y-2 transition group-hover:translate-y-0 group-hover:opacity-100"
          aria-hidden
        >
          <Play className="h-4 w-4 fill-current" />
        </span>
      </div>
      <div className="mt-3 truncate text-sm font-semibold">{title}</div>
      <div className="truncate text-xs text-zinc-500">{subtitle}</div>
    </Link>
  );
}

export function RowCards({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
      {children}
    </div>
  );
}
