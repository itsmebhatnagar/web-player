import { Loader2, Play, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { formatTime, toneFromKey } from "../lib/format";
import type { Playlist } from "../types";

export function PlaylistPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playQueue, playlists: userPlaylists, deletePlaylist, removeTrackFromPlaylist } = usePlayer();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const local = userPlaylists.find((p) => p.id === id);
    if (local) {
      setPlaylist(local);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .getPlaylist(id)
      .then(setPlaylist)
      .catch((err) => setError(err instanceof Error ? err.message : "Playlist not found"))
      .finally(() => setLoading(false));
  }, [id, userPlaylists]);

  if (loading) {
    return (
      <Page className="flex min-h-[50vh] items-center justify-center text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-pulse-400" />
        Loading playlist...
      </Page>
    );
  }

  if (error || !playlist) return <Page>{error || "Playlist not found."}</Page>;

  const total = playlist.tracks.reduce((s, t) => s + t.duration, 0);
  const tone = toneFromKey(playlist.id);

  const handleDelete = async () => {
    await deletePlaylist(playlist.id);
    navigate("/library");
  };

  return (
    <Page>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={playlist.imageUrl ?? playlist.tracks[0]?.imageUrl}
          alt={playlist.title}
          className="h-48 w-48 shrink-0 shadow-glow"
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Playlist</p>
          <h1 className="text-4xl font-extrabold md:text-5xl">{playlist.title}</h1>
          {playlist.description && <p className="mt-2 max-w-xl text-sm text-zinc-400">{playlist.description}</p>}
          <p className="mt-2 text-sm text-zinc-500">
            {playlist.owner} · {playlist.tracks.length} songs · {formatTime(total)}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void playQueue(playlist.tracks)}
              disabled={playlist.tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-pulse-500 px-5 py-2 text-sm font-semibold disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" /> Play
            </button>
            {playlist.isUserOwned && (
              <>
                <Link
                  to={`/create-playlist?edit=${playlist.id}`}
                  className="rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-4 py-2 text-sm text-rose-400 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8">
        {playlist.tracks.length === 0 ? (
          <p className="text-sm text-zinc-500">
            This playlist has no songs yet. Use the menu (•••) on any song to add it here.
          </p>
        ) : (
          playlist.tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i + 1}
              queue={playlist.tracks}
              onRemoveFromPlaylist={
                playlist.isUserOwned
                  ? (trackId) => {
                      void removeTrackFromPlaylist(playlist.id, trackId);
                    }
                  : undefined
              }
            />
          ))
        )}
      </div>
    </Page>
  );
}
