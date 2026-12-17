import { Heart, Home, Library, Plus, Radio, Search, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";

const item =
  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white";
const active = "bg-white/10 text-white";

export function Sidebar() {
  const { playlists, user } = usePlayer();
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "G";

  return (
    <aside className="hidden h-full w-[232px] shrink-0 flex-col border-r border-white/5 bg-ink-900 px-3 py-4 md:flex">
      <NavLink to="/" className="mb-6 flex items-center gap-2 px-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-pulse-500 shadow-glow">
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
            <path d="M8 5.5v13l11-6.5L8 5.5z" />
          </svg>
        </span>
        <span className="text-sm font-extrabold tracking-[0.18em]">PULSEBOX</span>
      </NavLink>

      <nav className="space-y-1">
        <NavLink to="/" end className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Home className="h-4 w-4" /> Home
        </NavLink>
        <NavLink to="/search" className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Search className="h-4 w-4" /> Search
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Library className="h-4 w-4" /> Library
        </NavLink>
        <NavLink to="/liked" className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Heart className="h-4 w-4" /> Liked songs
        </NavLink>
        <NavLink to="/podcasts" className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Radio className="h-4 w-4" /> Podcasts
        </NavLink>
      </nav>

      <div className="mt-6 flex items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Playlists
        <NavLink to="/create-playlist" className="rounded p-1 hover:bg-white/10 hover:text-white" title="Create playlist">
          <Plus className="h-3.5 w-3.5" />
        </NavLink>
      </div>
      <div className="mt-2 flex-1 space-y-1 overflow-auto">
        {playlists.length === 0 ? (
          <NavLink
            to="/create-playlist"
            className="block rounded-lg px-3 py-2 text-xs text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
          >
            + Create your first playlist
          </NavLink>
        ) : (
          playlists.map((p) => (
            <NavLink
              key={p.id}
              to={`/playlist/${p.id}`}
              className={({ isActive }) => `${item} ${isActive ? active : ""}`}
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="truncate">{p.title}</span>
            </NavLink>
          ))
        )}
      </div>

      <div className="mt-3 border-t border-white/5 pt-3">
        <NavLink to="/settings" className={({ isActive }) => `${item} ${isActive ? active : ""}`}>
          <Settings className="h-4 w-4" /> Settings
        </NavLink>
        <NavLink to="/login" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-pulse-500 to-cyan-400 text-xs font-bold">
            {initial}
          </span>
          <span className="truncate text-sm font-medium">{user?.name || "Sign in"}</span>
        </NavLink>
      </div>
    </aside>
  );
}
