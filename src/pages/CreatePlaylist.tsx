import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { usePlayer } from "../context/PlayerContext";
import { toneFromKey } from "../lib/format";

export function CreatePlaylist() {
  const [params] = useSearchParams();
  const editId = params.get("edit");
  const navigate = useNavigate();
  const { playlists, createPlaylist, updatePlaylist } = usePlayer();

  const existing = editId ? playlists.find((p) => p.id === editId) : undefined;
  const [name, setName] = useState(existing?.title ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setName(existing.title);
      setDescription(existing.description);
    }
  }, [existing]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError("Please enter a playlist name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (existing) {
        const updated = await updatePlaylist(existing.id, { title: clean, description });
        navigate(`/playlist/${updated.id}`);
      } else {
        const created = await createPlaylist({ title: clean, description });
        navigate(`/playlist/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save playlist");
    } finally {
      setSubmitting(false);
    }
  };

  const tone = toneFromKey(editId || name || "playlist");

  return (
    <Page className="max-w-xl">
      <h1 className="text-3xl font-extrabold">{existing ? "Edit playlist" : "Create playlist"}</h1>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6 sm:flex-row">
        <CoverArt
          tone={tone.tone}
          variant={tone.variant}
          imageUrl={existing?.imageUrl}
          className="h-40 w-40 shrink-0"
        />
        <div className="flex-1">
          <label className="text-xs text-zinc-500">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My JioSaavn Mix"
            className="mt-1 w-full rounded-xl bg-ink-800 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />
          <label className="mt-4 block text-xs text-zinc-500">Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Give it a mood."
            className="mt-1 w-full resize-none rounded-xl bg-ink-800 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />
          {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="mt-5 rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink-950 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Page>
  );
}
