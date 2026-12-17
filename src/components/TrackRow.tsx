import { Heart, ListPlus, MoreHorizontal, Pause, Play, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { formatTime, toneFromKey } from "../lib/format";
import { CoverArt } from "./CoverArt";
import type { Track } from "../types";

export function TrackRow({
  track,
  index,
  showAlbum = true,
  showCover = true,
  queue,
  onRemoveFromPlaylist,
}: {
  track: Track;
  index?: number;
  showAlbum?: boolean;
  showCover?: boolean;
  queue?: Track[];
  onRemoveFromPlaylist?: (trackId: string) => void;
}) {
  const {
    current,
    isPlaying,
    playQueue,
    toggle,
    liked,
    toggleLike,
    addToQueue,
    playlists,
    addTrackToPlaylist,
  } = usePlayer();
  const [menuOpen, setMenuOpen] = useState(false);

  const active = current?.id === track.id;
  const fallback = toneFromKey(track.id || track.title);

  const handlePlay = () => {
    if (active) {
      toggle();
      return;
    }
    void playQueue(queue && queue.length ? queue : [track], track.id);
  };

  return (
    <div
      className={`group relative grid items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 ${
        showAlbum ? "grid-cols-[24px_minmax(0,2fr)_minmax(0,1.5fr)_92px]" : "grid-cols-[24px_minmax(0,1fr)_92px]"
      } ${active ? "bg-white/5" : ""}`}
    >
      <button
        type="button"
        className="relative flex h-6 w-6 items-center justify-center text-zinc-500"
        onClick={handlePlay}
        aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
      >
        {!active && (
          <span className="tabular-nums group-hover:hidden">
            {index ?? ""}
          </span>
        )}
        {active && isPlaying ? (
          <>
            <span className="flex h-3.5 w-3.5 items-end justify-center gap-0.5 group-hover:hidden">
              <i className="h-2 w-0.5 animate-pulse bg-pulse-400" />
              <i className="h-3 w-0.5 animate-pulse bg-pulse-400" />
              <i className="h-1.5 w-0.5 animate-pulse bg-pulse-400" />
            </span>
            <Pause className="hidden h-3.5 w-3.5 fill-current text-pulse-400 group-hover:block" />
          </>
        ) : (
          <Play
            className={`h-3.5 w-3.5 fill-current ${
              active ? "block text-pulse-400" : index != null ? "hidden text-white group-hover:block" : "block text-white"
            }`}
          />
        )}
      </button>

      <div className="flex min-w-0 items-center gap-3">
        {showCover && (
          <CoverArt
            tone={fallback.tone}
            variant={fallback.variant}
            imageUrl={track.imageUrl}
            alt={track.title}
            className="h-10 w-10 shrink-0"
            rounded="rounded-md"
          />
        )}
        <div className="min-w-0">
          <button
            type="button"
            onClick={handlePlay}
            className={`block max-w-full truncate text-left font-medium ${active ? "text-pulse-400" : "text-zinc-100"}`}
          >
            {track.title}
            {track.explicit && (
              <span className="ml-2 rounded bg-zinc-700 px-1 text-[10px] font-bold text-zinc-300">E</span>
            )}
          </button>
          {track.artistId ? (
            <Link to={`/artist/${track.artistId}`} className="block truncate text-xs text-zinc-500 hover:underline">
              {track.artistName}
            </Link>
          ) : (
            <span className="block truncate text-xs text-zinc-500">{track.artistName}</span>
          )}
        </div>
      </div>

      {showAlbum && (
        track.albumId ? (
          <Link to={`/album/${track.albumId}`} className="hidden truncate text-zinc-500 hover:underline sm:block">
            {track.albumTitle}
          </Link>
        ) : (
          <span className="hidden truncate text-zinc-500 sm:block">{track.albumTitle}</span>
        )
      )}

      <div className="flex items-center justify-end gap-3 text-zinc-500">
        <button
          type="button"
          onClick={() => void toggleLike(track)}
          className={liked.has(track.id) ? "text-pulse-400" : "opacity-0 transition group-hover:opacity-100 hover:text-white"}
          aria-label="Toggle like"
        >
          <Heart className={`h-4 w-4 ${liked.has(track.id) ? "fill-current" : ""}`} />
        </button>
        <span className="w-10 text-right tabular-nums">{formatTime(track.duration)}</span>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="opacity-70 transition hover:text-white group-hover:opacity-100"
          aria-label="Track options"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {menuOpen && (
        <div
          className="absolute right-3 top-11 z-30 w-52 rounded-xl border border-white/10 bg-ink-800 p-1.5 text-xs text-zinc-200 shadow-xl"
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            type="button"
            onClick={() => {
              addToQueue(track);
              setMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-white/10"
          >
            <ListPlus className="h-3.5 w-3.5" /> Add to queue
          </button>
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                void addTrackToPlaylist(pl.id, track);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 truncate rounded-lg px-3 py-2 text-left hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" /> Add to {pl.title}
            </button>
          ))}
          {onRemoveFromPlaylist && (
            <button
              type="button"
              onClick={() => {
                onRemoveFromPlaylist(track.id);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-400 hover:bg-white/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove from playlist
            </button>
          )}
        </div>
      )}
    </div>
  );
}
