import { ListMusic } from "lucide-react";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "../components/Page";
import { Spinner } from "../components/States";
import { usePlayer } from "../context/PlayerContext";

export function CreatePlaylist() {
  const navigate = useNavigate();
  const { createPlaylist, likedTracks, playlists } = usePlayer();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [seedLiked, setSeedLiked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const titleError = title.trim().length === 0 ? "Give the playlist a name" : title.trim().length > 80 ? "Keep it under 80 characters" : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (titleError) {
      setError(titleError);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createPlaylist({
        title: title.trim(),
        description: description.trim(),
        tracks: seedLiked ? likedTracks : undefined,
      });
      navigate(`/playlist/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the playlist");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page className="max-w-2xl">
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Create playlist</h1>
        <p className="mt-2 text-sm text-muted">
          Name it, add a note about the mood, then fill it from any track’s ⋯ menu. You already have{" "}
          <span className="mono-data font-medium text-ink">{playlists.length}</span> playlist
          {playlists.length === 1 ? "" : "s"}.
        </p>
      </header>

      <form onSubmit={submit} className="panel space-y-5 p-5 sm:p-6" noValidate>
        <div>
          <label htmlFor="pl-title" className="eyebrow mb-1.5 block">
            Title
          </label>
          <input
            id="pl-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            maxLength={100}
            placeholder="Late night coding"
            className="input"
            aria-invalid={Boolean(titleError && title.length > 0)}
            aria-describedby="pl-title-help"
            autoFocus
          />
          <p id="pl-title-help" className={`mt-1.5 text-xs ${titleError && title.length > 0 ? "text-danger" : "text-faint"}`}>
            {titleError && title.length > 0 ? titleError : "Up to 80 characters. Shown in the sidebar."}
          </p>
        </div>

        <div>
          <label htmlFor="pl-desc" className="eyebrow mb-1.5 block">
            Description <span className="normal-case tracking-normal text-faint">(optional)</span>
          </label>
          <textarea
            id="pl-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="Slow builds and clean beats for deep work."
            className="input min-h-[5.5rem] resize-y py-2.5"
          />
        </div>

        {likedTracks.length > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-bg p-3">
            <input
              type="checkbox"
              checked={seedLiked}
              onChange={(e) => setSeedLiked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]"
            />
            <span>
              <span className="block text-sm font-medium text-ink">
                Start with your {likedTracks.length} liked {likedTracks.length === 1 ? "song" : "songs"}
              </span>
              <span className="block text-xs text-muted">You can remove any track from the playlist afterwards.</span>
            </span>
          </label>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? <Spinner /> : <ListMusic className="h-3.5 w-3.5" />}
            {submitting ? "Creating…" : "Create playlist"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </Page>
  );
}
