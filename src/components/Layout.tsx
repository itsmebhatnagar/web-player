import { History, Moon, Search, Settings as SettingsIcon, Sun } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { MobileNav } from "./MobileNav";
import { PlayerBar } from "./PlayerBar";
import { RightRail } from "./RightRail";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { BrandMark, Sidebar } from "./Sidebar";
import { TopSearch } from "./TopSearch";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const phoneSearchRef = useRef<HTMLInputElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const player = usePlayer();
  const {
    current,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    theme,
    toggleTheme,
  } = player;

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  const openShortcuts = useCallback(() => setHelpOpen(true), []);
  const closeShortcuts = useCallback(() => setHelpOpen(false), []);

  useEffect(() => {
    if (location.pathname === "/search/results") {
      setSearchQuery(new URLSearchParams(location.search).get("q") ?? "");
    }
  }, [location.pathname, location.search]);

  const focusSearch = useCallback(() => {
    const input = [searchRef.current, phoneSearchRef.current].find(
      (el) => el && el.offsetParent !== null,
    );
    if (input) {
      input.focus();
      input.select();
      return;
    }
    navigate("/search");
    window.setTimeout(() => window.dispatchEvent(new Event("paradox:focus-search")), 60);
  }, [navigate]);

  const submitSearch = useCallback(() => {
    const q = searchQuery.trim();
    if (q) navigate(`/search/results?q=${encodeURIComponent(q)}`);
  }, [navigate, searchQuery]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === "k") {
          e.preventDefault();
          focusSearch();
        }
        return;
      }
      if (e.altKey) return;

      if (isTypingTarget(e.target)) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }

      const key = e.key;
      if (key === "?") {
        e.preventDefault();
        setHelpOpen((open) => !open);
        return;
      }
      if (helpOpen && key === "Escape") {
        setHelpOpen(false);
        return;
      }
      if (e.repeat && (key === " " || key === "n" || key === "p")) return;

      const onControl = e.target instanceof HTMLElement && Boolean(e.target.closest("button, a, [role='button']"));

      switch (key) {
        case " ":
          if (onControl) return;
          e.preventDefault();
          toggle();
          break;
        case "ArrowRight":
          if (!player.current) return;
          e.preventDefault();
          seek(player.progress + (e.shiftKey ? 15 : 5));
          break;
        case "ArrowLeft":
          if (!player.current) return;
          e.preventDefault();
          seek(player.progress - (e.shiftKey ? 15 : 5));
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(player.volume + 0.05);
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(player.volume - 0.05);
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "s":
        case "S":
          toggleShuffle();
          break;
        case "r":
        case "R":
          cycleRepeat();
          break;
        case "n":
        case "N":
          void next();
          break;
        case "p":
        case "P":
          void prev();
          break;
        case "l":
        case "L":
          if (current && current.type !== "episode") void toggleLike(current);
          break;
        case "/":
          e.preventDefault();
          focusSearch();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    focusSearch,
    helpOpen,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    current,
    player.current,
    player.progress,
    player.volume,
  ]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-bg">
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-[70] rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white focus:not-sr-only focus:z-[70]"
      >
        Skip to content
      </a>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_320px]">
        <div className="hidden min-h-0 lg:block">
          <Sidebar onShowShortcuts={openShortcuts} />
        </div>

        <div className="relative flex min-h-0 min-w-0 flex-col">
          {/* Phone header */}
          <header className="flex items-center justify-between gap-3 bg-bg px-4 py-2.5 lg:hidden">
            <Link to="/" aria-label="Paradox home">
              <BrandMark compact />
            </Link>
            <div className="flex items-center gap-0.5">
              <Link to="/history" className="icon-btn" aria-label="Listening history">
                <History className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="icon-btn"
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Link to="/search" className="icon-btn" aria-label="Search">
                <Search className="h-4 w-4" />
              </Link>
              <Link to="/settings" className="icon-btn" aria-label="Settings">
                <SettingsIcon className="h-4 w-4" />
              </Link>
            </div>
          </header>

          <div className="px-4 pb-2 lg:hidden">
            <TopSearch
              id="mobile-top-search"
              inputRef={phoneSearchRef}
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={submitSearch}
            />
          </div>

          <div className="pointer-events-none absolute left-1/2 top-4 z-30 hidden w-[min(36rem,calc(100%-4rem))] -translate-x-1/2 lg:block">
            <div className="pointer-events-auto">
              <TopSearch
                id="top-search"
                inputRef={searchRef}
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={submitSearch}
              />
            </div>
          </div>

          <main
            ref={mainRef}
            id="main-content"
            className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-raised via-surface to-surface pb-8 lg:mr-2 lg:mt-2 lg:rounded-xl lg:pt-14 lg:shadow-panel"
          >
            <div key={location.pathname} className="page-enter">
              <Outlet />
            </div>
          </main>
        </div>

        <div className="hidden min-h-0 xl:block">
          <RightRail />
        </div>
      </div>

      <PlayerBar onShowShortcuts={openShortcuts} />
      <MobileNav />
      <ShortcutsDialog open={helpOpen} onClose={closeShortcuts} />
    </div>
  );
}
