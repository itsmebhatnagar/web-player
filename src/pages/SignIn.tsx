import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { usePlayer } from "../context/PlayerContext";

export function SignIn() {
  const navigate = useNavigate();
  const { login } = usePlayer();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password, name: name.trim() || undefined });
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-ink-950 lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <CoverArt tone="magenta" variant={1} className="absolute inset-0 h-full w-full" rounded="rounded-none" />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute left-8 top-8 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-pulse-500">
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
              <path d="M8 5.5v13l11-6.5L8 5.5z" />
            </svg>
          </span>
          <span className="text-sm font-extrabold tracking-[0.18em]">PULSEBOX</span>
        </div>
      </div>
      <div className="flex items-center justify-center px-6">
        <form onSubmit={onSubmit} className="w-full max-w-sm">
          <h1 className="text-3xl font-extrabold">Sign in</h1>
          <p className="mt-1 text-sm text-zinc-500">Sync your playlists, liked songs, and listening history.</p>

          <label className="mt-6 block text-xs text-zinc-500">Display name (optional)</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1 w-full rounded-xl bg-ink-800 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />

          <label className="mt-4 block text-xs text-zinc-500">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1 w-full rounded-xl bg-ink-800 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />

          <label className="mt-4 block text-xs text-zinc-500">Password</label>
          <input
            type="password"
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 4 characters"
            className="mt-1 w-full rounded-xl bg-ink-800 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />

          {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-full bg-pulse-500 py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Continue"}
          </button>

          <Link
            to="/"
            className="mt-3 block w-full rounded-full bg-white/10 py-2.5 text-center text-sm hover:bg-white/15"
          >
            Continue without signing in
          </Link>
        </form>
      </div>
    </div>
  );
}
