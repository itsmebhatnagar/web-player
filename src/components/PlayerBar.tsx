import {
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  MonitorSmartphone,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { formatTime, toneFromKey } from "../lib/format";
import { CoverArt } from "./CoverArt";

export function PlayerBar() {
  const {
    current,
    isPlaying,
    isLoadingAudio,
    audioError,
    progress,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    liked,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleLike,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  if (!current) {
    return (
      <footer className="z-20 flex h-[76px] shrink-0 items-center justify-between border-t border-white/5 bg-ink-900/95 px-4 text-xs text-zinc-500 backdrop-blur">
        <span>Select any song, album, or playlist to start streaming from JioSaavn.</span>
        <div className="flex items-center gap-3">
          <Link to="/queue" className="hover:text-white" title="Queue">
            <ListMusic className="h-4 w-4" />
          </Link>
          <Link to="/devices" className="hover:text-white" title="Devices">
            <MonitorSmartphone className="h-4 w-4" />
          </Link>
        </div>
      </footer>
    );
  }

  const safeDuration = duration > 0 ? duration : 1;
  const pct = Math.min(100, Math.max(0, (progress / safeDuration) * 100));
  const fallback = toneFromKey(current.id || current.title);

  return (
    <footer className="z-20 grid h-[76px] shrink-0 grid-cols-[1fr_auto] items-center gap-4 border-t border-white/5 bg-ink-900/95 px-3 backdrop-blur md:grid-cols-[1.1fr_1.4fr_1.1fr] md:px-4">
      <div className="flex min-w-0 items-center gap-3">
        <CoverArt
          tone={fallback.tone}
          variant={fallback.variant}
          imageUrl={current.imageUrl}
          alt={current.title}
          className="h-12 w-12 shrink-0"
          rounded="rounded-md"
        />
        <div className="min-w-0">
          {current.albumId ? (
            <Link to={`/album/${current.albumId}`} className="block truncate text-sm font-semibold hover:underline">
              {current.title}
            </Link>
          ) : (
            <span className="block truncate text-sm font-semibold">{current.title}</span>
          )}
          {current.artistId ? (
            <Link to={`/artist/${current.artistId}`} className="block truncate text-xs text-zinc-500 hover:underline">
              {current.artistName}
            </Link>
          ) : (
            <span className="block truncate text-xs text-zinc-500">{current.artistName}</span>
          )}
          {audioError && <span className="block truncate text-[11px] text-rose-400">{audioError}</span>}
        </div>
        {current.type !== "episode" && (
          <button
            type="button"
            onClick={() => void toggleLike(current)}
            className={liked.has(current.id) ? "text-pulse-400" : "text-zinc-500 hover:text-white"}
            aria-label={liked.has(current.id) ? "Remove from liked songs" : "Save to liked songs"}
          >
            <Heart className={`h-4 w-4 ${liked.has(current.id) ? "fill-current" : ""}`} />
          </button>
        )}
      </div>

      <div className="hidden flex-col items-center md:flex">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleShuffle}
            className={shuffle ? "text-pulse-400" : "text-zinc-500 hover:text-white"}
            title="Shuffle"
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => void prev()} className="text-zinc-300 hover:text-white" title="Previous">
            <SkipBack className="h-5 w-5 fill-current" />
          </button>
          <button
            type="button"
            onClick={toggle}
            className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink-950"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isLoadingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current pl-0.5" />
            )}
          </button>
          <button type="button" onClick={() => void next()} className="text-zinc-300 hover:text-white" title="Next">
            <SkipForward className="h-5 w-5 fill-current" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            className={repeat !== "off" ? "text-pulse-400" : "text-zinc-500 hover:text-white"}
            title={`Repeat: ${repeat}`}
          >
            {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
          </button>
        </div>
        <div className="mt-1 flex w-full max-w-xl items-center gap-2 text-[11px] tabular-nums text-zinc-500">
          <span>{formatTime(progress)}</span>
          <input
            className="accent h-1 w-full"
            type="range"
            min={0}
            max={duration || 1}
            value={Math.min(progress, duration || 1)}
            onChange={(e) => seek(Number(e.target.value))}
            style={{ ["--progress" as string]: `${pct}%` }}
          />
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 text-zinc-400">
        <Link to="/lyrics" className="hidden hover:text-white lg:block" title="Lyrics">
          <Mic2 className="h-4 w-4" />
        </Link>
        <Link to="/queue" className="hidden hover:text-white lg:block" title="Queue">
          <ListMusic className="h-4 w-4" />
        </Link>
        <Link to="/devices" className="hidden hover:text-white md:block" title="Devices">
          <MonitorSmartphone className="h-4 w-4" />
        </Link>
        <div className="hidden items-center gap-2 md:flex">
          <button type="button" onClick={toggleMute} className="hover:text-white" title={muted ? "Unmute" : "Mute"}>
            {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            className="accent w-24"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            style={{ ["--progress" as string]: `${(muted ? 0 : volume) * 100}%` }}
          />
        </div>
        <button
          type="button"
          onClick={toggle}
          className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink-950 md:hidden"
        >
          {isLoadingAudio ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
        </button>
      </div>
    </footer>
  );
}
