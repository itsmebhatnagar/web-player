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
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { formatTime, toneFromKey } from "../lib/format";
import { CometProgress } from "./CometProgress";
import { CoverArt } from "./CoverArt";

export function PlayerBar({ onShowShortcuts }: { onShowShortcuts?: () => void }) {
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
    likedTracks,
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

  if (!current) return null;

  const safeDuration = duration > 0 ? duration : 1;
  const pct = Math.min(100, Math.max(0, (progress / safeDuration) * 100));
  const fallback = toneFromKey(current.id || current.title);
  const isLiked = liked.has(current.id) || likedTracks.some((t) => t.id === current.id);
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <footer className="relative shrink-0 border-t border-line bg-bg">
      {/* Phone progress comet */}
      <div className="absolute inset-x-0 -top-px h-0.5 bg-raised lg:hidden" aria-hidden>
        <div className="relative h-full transition-[width] duration-150" style={{ width: `${pct}%` }}>
          <div
            className="h-full rounded-r-full"
            style={{
              background:
                "linear-gradient(90deg, rgb(4 120 87 / 0), rgb(16 185 129 / 0.65) 55%, rgb(var(--accent)) 82%, rgb(158 255 190))",
              boxShadow: "0 0 10px rgb(var(--accent) / 0.65)",
            }}
          />
          {pct > 0 && (
            <span
              className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-accent"
              style={{ boxShadow: "0 0 6px rgb(var(--accent) / 0.95), 0 0 14px rgb(var(--accent) / 0.55)" }}
            />
          )}
        </div>
      </div>

      <div className="grid h-[72px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.5fr)_minmax(0,1.05fr)] lg:gap-5 lg:px-5">
        {/* Track identity */}
        <div className="flex min-w-0 items-center gap-3">
          <Link to={current.albumId ? `/album/${current.albumId}` : "/queue"} className="shrink-0" aria-label="Open current album">
            <CoverArt
              tone={fallback.tone}
              variant={fallback.variant}
              imageUrl={current.imageUrl}
              alt={current.title}
              className="h-11 w-11 sm:h-12 sm:w-12"
              rounded="rounded-md"
            />
          </Link>
          <div className="min-w-0">
            {current.albumId ? (
              <Link to={`/album/${current.albumId}`} className="block truncate text-sm font-semibold text-ink hover:underline">
                {current.title}
              </Link>
            ) : (
              <span className="block truncate text-sm font-semibold text-ink">{current.title}</span>
            )}
            {current.artistId ? (
              <Link to={`/artist/${current.artistId}`} className="block truncate text-xs text-muted hover:text-ink hover:underline">
                {current.artistName}
              </Link>
            ) : (
              <span className="block truncate text-xs text-muted">{current.artistName}</span>
            )}
            {audioError ? (
              <span className="block truncate text-2xs font-medium text-danger" role="alert">
                {audioError}
              </span>
            ) : null}
          </div>
          {current.type !== "episode" && (
            <button
              type="button"
              onClick={() => void toggleLike(current)}
              className={`icon-btn hidden sm:inline-grid ${isLiked ? "text-danger hover:text-danger" : ""}`}
              aria-label={isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
              aria-pressed={isLiked}
            >
              <Heart className={`h-[18px] w-[18px] ${isLiked ? "fill-current" : ""}`} />
            </button>
          )}
        </div>

        {/* Transport + seek */}
        <div className="flex flex-col items-center justify-center gap-1.5">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`icon-btn hidden sm:inline-grid ${shuffle ? "icon-btn-active" : ""}`}
              aria-label="Shuffle"
              aria-pressed={shuffle}
              title="Shuffle (S)"
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void prev()}
              className="icon-btn hidden sm:inline-grid"
              aria-label="Previous track"
              title="Previous"
            >
              <SkipBack className="h-[18px] w-[18px] fill-current" />
            </button>
            <button
              type="button"
              onClick={toggle}
              className="grid h-10 w-10 min-h-[2.5rem] min-w-[2.5rem] place-items-center rounded-full bg-accent-solid text-on-accent shadow-panel transition-colors duration-150 hover:bg-accent-hover active:scale-95"
              aria-label={isPlaying ? "Pause" : "Play"}
              title="Play / Pause (Space)"
            >
              {isLoadingAudio ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-[18px] w-[18px] fill-current" />
              ) : (
                <Play className="h-[18px] w-[18px] translate-x-[1px] fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void next()}
              className="icon-btn"
              aria-label="Next track"
              title="Next"
            >
              <SkipForward className="h-[18px] w-[18px] fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className={`icon-btn hidden sm:inline-grid ${repeat !== "off" ? "icon-btn-active" : ""}`}
              aria-label={`Repeat: ${repeat}`}
              aria-pressed={repeat !== "off"}
              title="Repeat (R)"
            >
              {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </button>
          </div>

          <div className="hidden w-full max-w-xl items-center gap-2.5 lg:flex">
            <span className="mono-data w-10 text-right text-2xs text-muted">{formatTime(progress)}</span>
            <CometProgress
              value={Math.min(progress, safeDuration)}
              max={safeDuration}
              onChange={seek}
              active={isPlaying}
              label="Seek"
              valueText={`${formatTime(progress)} of ${formatTime(duration)}`}
            />
            <span className="mono-data w-10 text-2xs text-muted">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Utilities */}
        <div className="hidden items-center justify-end gap-1 lg:flex">
          <button
            type="button"
            onClick={onShowShortcuts}
            className="mr-1 hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-2xs text-faint transition-colors hover:bg-raised hover:text-ink 2xl:flex"
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
          >
            <span className="kbd">␣</span>
            <span className="kbd">←→</span>
            <span className="kbd">M</span>
          </button>
          <Link to="/lyrics" className="icon-btn" aria-label="Lyrics" title="Lyrics">
            <Mic2 className="h-4 w-4" />
          </Link>
          <Link to="/queue" className="icon-btn" aria-label="Queue" title="Queue">
            <ListMusic className="h-4 w-4" />
          </Link>
          <Link to="/devices" className="icon-btn" aria-label="Devices" title="Devices">
            <MonitorSmartphone className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={toggleMute}
            className="icon-btn"
            aria-label={muted ? "Unmute" : "Mute"}
            title="Mute (M)"
          >
            <VolumeIcon className="h-4 w-4" />
          </button>
          <div className="ml-1 w-24">
            <CometProgress
              value={muted ? 0 : volume}
              max={1}
              step={0.02}
              active={isPlaying && !muted}
              compact
              onChange={(v) => setVolume(v)}
              label="Volume"
              valueText={`Volume ${Math.round((muted ? 0 : volume) * 100)}%`}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
