import {
  Heart,
  History as HistoryIcon,
  Home,
  Keyboard,
  Library,
  ListMusic,
  MonitorSmartphone,
  Moon,
  Plus,
  Podcast,
  Search,
  Settings as SettingsIcon,
  Sun,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";

const navItem =
  "flex min-h-[2.5rem] items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-medium text-muted transition-colors duration-150 ease-out hover:text-ink";
const navActive = "font-bold text-ink hover:text-ink";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-end justify-center gap-[3px] pb-1" aria-hidden>
        <i className="w-[3px] rounded-sm bg-accent/60" style={{ height: "9px" }} />
        <i className="w-[3px] rounded-sm bg-accent" style={{ height: "16px" }} />
        <i className="w-[3px] rounded-sm bg-accent/80" style={{ height: "12px" }} />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-lg font-bold tracking-tight text-ink">Paradox</span>
        </span>
      )}
    </span>
  );
}

function Divider() {
  return <hr className="mx-3 my-3 border-line" />;
}

export function Sidebar({ onShowShortcuts }: { onShowShortcuts?: () => void }) {
  const { playlists, user, theme, toggleTheme } = usePlayer();

  return (
    <aside className="flex h-full min-h-0 flex-col px-2 py-3">
      <div className="shrink-0 px-3 pb-2 pt-2">
        <NavLink to="/" className="inline-flex" aria-label="Paradox home">
          <BrandMark />
        </NavLink>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <nav aria-label="Primary" className="space-y-0.5">
          <NavLink to="/" end className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <Home className="h-5 w-5" /> Home
          </NavLink>
          <NavLink to="/search" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <Search className="h-5 w-5" /> Search
          </NavLink>
          <NavLink to="/library" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <Library className="h-5 w-5" /> Library
          </NavLink>
        </nav>

        <Divider />

        <nav aria-label="Library" className="space-y-0.5">
          <NavLink to="/liked" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <Heart className="h-5 w-5" /> Liked Songs
          </NavLink>
          <NavLink to="/podcasts" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <Podcast className="h-5 w-5" /> Podcasts
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <HistoryIcon className="h-5 w-5" /> Listening history
          </NavLink>
          <NavLink to="/devices" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <MonitorSmartphone className="h-5 w-5" /> Devices
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `${navItem} ${isActive ? navActive : ""}`}>
            <SettingsIcon className="h-5 w-5" /> Settings
          </NavLink>
        </nav>

        <Divider />

        <div className="flex items-center justify-between pb-1 pl-3 pr-1">
          <span className="eyebrow flex items-center gap-1.5">
            <ListMusic className="h-3.5 w-3.5" /> Playlists
          </span>
          <NavLink
            to="/create-playlist"
            className="icon-btn h-8 min-h-8 w-8 min-w-8"
            aria-label="Create playlist"
            title="Create playlist"
          >
            <Plus className="h-4 w-4" />
          </NavLink>
        </div>

        {playlists.length === 0 ? (
          <NavLink
            to="/create-playlist"
            className="flex min-h-[2.5rem] items-center rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            + Create playlist
          </NavLink>
        ) : (
          <div className="space-y-0.5">
            {playlists.map((pl) => (
              <NavLink
                key={pl.id}
                to={`/playlist/${pl.id}`}
                className={({ isActive }) =>
                  `${navItem} ${isActive ? navActive : ""}`
                }
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: pl.color || "rgb(var(--accent))" }}
                  aria-hidden
                />
                <span className="break-words leading-snug">{pl.title}</span>
              </NavLink>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line px-2 pb-1 pt-2.5">
        <div className="flex items-center gap-1">
          <NavLink
            to={user ? "/settings" : "/login"}
            className="flex min-h-[2.75rem] min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-raised"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-raised text-xs font-bold text-ink">
              {(user?.name ?? "Guest Listener")
                .split(/\s+/)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block whitespace-nowrap text-sm font-semibold text-ink">
                {user ? user.name : "Guest Listener"}
              </span>
              <span className="block whitespace-nowrap text-xs text-faint">
                {user ? "Account" : "Sign in"}
              </span>
            </span>
          </NavLink>
          <button
            type="button"
            onClick={toggleTheme}
            className="icon-btn shrink-0"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {onShowShortcuts && (
            <button
              type="button"
              onClick={onShowShortcuts}
              className="icon-btn shrink-0"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
