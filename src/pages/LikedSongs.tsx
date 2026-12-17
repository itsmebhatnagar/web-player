import { Heart, Play } from "lucide-react";
import { Link } from "react-router-dom";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";

export function LikedSongs() {
  const { likedTracks, playQueue } = usePlayer();

  return (
    <Page>
      <div className="flex items-end gap-5">
        <div className="grid h-36 w-36 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pulse-500 to-indigo-700 shadow-glow">
          <Heart className="h-14 w-14 fill-white text-white" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Playlist</p>
          <h1 className="text-4xl font-extrabold">Liked songs</h1>
          <p className="mt-1 text-sm text-zinc-500">{likedTracks.length} songs</p>
          <button
            type="button"
            onClick={() => void playQueue(likedTracks)}
            disabled={likedTracks.length === 0}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" /> Play
          </button>
        </div>
      </div>

      <div className="mt-8">
        {likedTracks.length === 0 ? (
          <div className="rounded-2xl bg-ink-800/50 p-6 text-sm text-zinc-400">
            Songs you like will appear here.{" "}
            <Link to="/search" className="text-pulse-400 hover:underline">
              Search JioSaavn
            </Link>{" "}
            to find music.
          </div>
        ) : (
          likedTracks.map((t, i) => (
            <TrackRow key={t.id} track={t} index={i + 1} queue={likedTracks} />
          ))
        )}
      </div>
    </Page>
  );
}
