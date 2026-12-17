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
  const isLiked = liked.has(track.id);

  const handlePlay = () => {
    if (active) {
      toggle();
      return;
    }
    void playQueue(queue && queue.length ? queue : [track], track.id);
  };

  return (
    <div
      className={`group relative grid items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ease-out hover:bg-raised/70 ${
        showAlbum
          ? "grid-cols-[20px_minmax(0,2fr)_minmax(0,1.4fr)_auto] md:grid-cols-[24px_minmax(0,2fr)_minmax(0,1.4fr)_auto]"
          : "grid-cols-[20px_minmax(0,1fr)_auto] md:grid-cols-[24px_minmax(0,1fr)_auto]"
      } ${active ? "bg-accent-soft/70" : ""}`}
    >
      <button
        type="button"
        className="relative flex h-6 w-6 items-center justify-center text-faint"
        onClick={handlePlay}
        aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
      >
        {!active && (
          <span className="mono-data text-2xs text-faint group-hover:hidden">{index ?? "–"}</span>
        )}
        {active && isPlaying ? (
          <>
            <span className="flex h-3.5 items-end justify-center gap-[3px] group-hover:hidden" aria-hidden>
              <i className="w-[3px] origin-bottom animate-[eq-bounce_0.9s_ease-in-out_infinite] rounded-sm bg-accent" style={{ height: "8px", animationDelay: "0ms" }} />
              <i className="w-[3px] origin-bottom animate-[eq-bounce_0.9s_ease-in-out_infinite] rounded-sm bg-accent" style={{ height: "13px", animationDelay: "160ms" }} />
              <i className="w-[3px] origin-bottom animate-[eq-bounce_0.9s_ease-in-out_infinite] rounded-sm bg-accent" style={{ height: "5px", animationDelay: "320ms" }} />
            </span>
            <Pause className="hidden h-3.5 w-3.5 fill-accent text-accent group-hover:block" />
          </>
        ) : (
          <Play
            className={`h-3.5 w-3.5 fill-current ${
              active ? "text-accent" : index != null ? "text-ink opacity-0 group-hover:opacity-100" : "text-ink"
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
            alt=""
            className="h-10 w-10 shrink-0"
            rounded="rounded-md"
          />
        )}
        <div className="min-w-0">
          <button
            type="button"
            onClick={handlePlay}
            className={`block max-w-full break-words text-left font-medium leading-snug ${active ? "text-accent-ink" : "text-ink"}`}
          >
            {track.title}
            {track.explicit && (
              <span className="ml-2 rounded-sm border border-line-strong px-1 text-[10px] font-semibold leading-4 text-muted" aria-label="Explicit">
                E
              </span>
            )}
          </button>
          <div className="break-words text-xs leading-snug text-faint">

            {track.artistId ? (
              <Link to={`/artist/${track.artistId}`} className="hover:text-ink hover:underline">
                {track.artistName}
              </Link>
            ) : (
              track.artistName
            )}
          </div>
        </div>
      </div>

      {showAlbum && (
        track.albumId ? (
          <Link to={`/album/${track.albumId}`} className="hidden break-words text-faint leading-snug hover:text-ink hover:underline md:block">
            {track.albumTitle}
          </Link>
        ) : (
          <span className="hidden break-words text-faint leading-snug md:block">{track.albumTitle}</span>
        )
      )}

      <div className="flex items-center justify-end gap-2 text-faint">
        <button
          type="button"
          onClick={() => void toggleLike(track)}
          className={`icon-btn h-8 w-8 min-h-8 min-w-8 ${isLiked ? "text-danger" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"}`}
          aria-label={isLiked ? `Remove ${track.title} from Liked Songs` : `Add ${track.title} to Liked Songs`}
          aria-pressed={isLiked}
        >
          <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
        </button>
        <span className="mono-data w-10 text-right text-2xs text-muted">{formatTime(track.duration)}</span>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="icon-btn h-8 w-8 min-h-8 min-w-8 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`${track.title} options`}
          aria-expanded={menuOpen}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {menuOpen && (
        <div
          className="absolute right-3 top-11 z-30 w-56 rounded-lg border border-line bg-surface p-1.5 text-xs shadow-float"
          onMouseLeave={() => setMenuOpen(false)}
        >
          <button
            type="button"
            onClick={() => {
              addToQueue(track);
              setMenuOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-ink hover:bg-raised"
          >
            <ListPlus className="h-3.5 w-3.5 text-muted" /> Add to queue
          </button>
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                void addTrackToPlaylist(pl.id, track);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2.5 truncate rounded-md px-3 py-2 text-left text-ink hover:bg-raised"
            >
              <Plus className="h-3.5 w-3.5 shrink-0 text-muted" /> Add to {pl.title}
            </button>
          ))}
          {onRemoveFromPlaylist && (
            <button
              type="button"
              onClick={() => {
                onRemoveFromPlaylist(track.id);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-danger hover:bg-danger/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove from playlist
            </button>
          )}
        </div>
      )}
    </div>
  );
}
