import { CornerDownLeft, Play, Search } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import type { SearchResultsPayload, Track } from "../types";
import { CoverArt } from "./CoverArt";
import { Skeleton } from "./States";

type SuggestionKind = "song" | "artist" | "album" | "playlist" | "podcast" | "all";

interface Suggestion {
  key: string;
  kind: SuggestionKind;
  id: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  song?: Track;
}

interface SuggestionGroup {
  label: string;
  items: Suggestion[];
}

interface TopSearchProps {
  id: string;
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

const SEARCH_PATH: Record<Exclude<SuggestionKind, "song" | "all" | "podcast">, string> = {
  artist: "artist",
  album: "album",
  playlist: "playlist",
};

function buildGroups(results: SearchResultsPayload): SuggestionGroup[] {
  const groups: SuggestionGroup[] = [];

  const songs: Suggestion[] = results.tracks.slice(0, 4).map((t) => ({
    key: `song-${t.id}`,
    kind: "song",
    id: t.id,
    title: t.title,
    subtitle: t.artistName || t.subtitle || "Song",
    imageUrl: t.imageUrl,
    song: t,
  }));
  if (songs.length) groups.push({ label: "Songs", items: songs });

  const artists: Suggestion[] = results.artists.slice(0, 3).map((a) => ({
    key: `artist-${a.id}`,
    kind: "artist",
    id: a.id,
    title: a.name,
    subtitle: a.subtitle || "Artist",
    imageUrl: a.imageUrl,
  }));
  if (artists.length) groups.push({ label: "Artists", items: artists });

  const albums: Suggestion[] = results.albums.slice(0, 3).map((a) => ({
    key: `album-${a.id}`,
    kind: "album",
    id: a.id,
    title: a.title,
    subtitle: a.subtitle || a.artistName || "Album",
    imageUrl: a.imageUrl,
  }));
  if (albums.length) groups.push({ label: "Albums", items: albums });

  const playlists: Suggestion[] = results.playlists.slice(0, 2).map((p) => ({
    key: `playlist-${p.id}`,
    kind: "playlist",
    id: p.id,
    title: p.title,
    subtitle: p.owner || "Playlist",
    imageUrl: p.imageUrl,
  }));

  const podcasts: Suggestion[] = results.podcasts.slice(0, 2).map((p) => ({
    key: `podcast-${p.id}`,
    kind: "podcast",
    id: p.id,
    title: p.title,
    subtitle: p.publisher || "Podcast",
    imageUrl: p.imageUrl,
  }));
  const shows = [...playlists, ...podcasts];
  if (shows.length) groups.push({ label: "Playlists & podcasts", items: shows });

  return groups;
}

export function TopSearch({ id, inputRef, value, onChange, onSubmit }: TopSearchProps) {
  const navigate = useNavigate();
  const { playQueue } = usePlayer();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [results, setResults] = useState<SearchResultsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);

  const trimmed = value.trim();

  useEffect(() => {
    if (!focused || trimmed.length === 0) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setResults(null);
    setActive(-1);

    const timer = window.setTimeout(() => {
      api
        .search(trimmed, 6)
        .then((next) => {
          if (!cancelled) setResults(next);
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof Error ? err.message : "Search failed");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed, focused, attempt]);

  const groups = useMemo(
    () => (results && trimmed.length > 0 ? buildGroups(results) : []),
    [results, trimmed],
  );

  const flat = useMemo<Suggestion[]>(() => {
    const items = groups.flatMap((g) => g.items);
    if (items.length === 0 && trimmed.length > 0) return [];
    return [
      ...items,
      {
        key: "all",
        kind: "all",
        id: "all",
        title: `See all results for “${trimmed}”`,
        subtitle: "",
      },
    ];
  }, [groups, trimmed]);

  const panelVisible = focused && !dismissed && trimmed.length > 0;

  useEffect(() => {
    if (active < 0) return;
    const node = listRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${active}"]`,
    );
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const closePanel = () => {
    setDismissed(true);
    setActive(-1);
  };

  const choose = (item: Suggestion) => {
    closePanel();
    inputRef.current?.blur();
    if (item.kind === "song" && item.song && results) {
      void playQueue(results.tracks, item.id);
      return;
    }
    if (item.kind === "all") {
      navigate(`/search/results?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    if (item.kind === "song") return;
    if (item.kind === "podcast") {
      navigate(`/search/results?q=${encodeURIComponent(item.title)}`);
      return;
    }
    navigate(`/${SEARCH_PATH[item.kind]}/${item.id}`);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (panelVisible) {
        e.preventDefault();
        closePanel();
      } else {
        inputRef.current?.blur();
      }
      return;
    }
    if (!panelVisible) {
      if (e.key === "ArrowDown" && trimmed.length > 0) {
        e.preventDefault();
        setDismissed(false);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flat.length === 0) return;
      setActive((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length === 0) return;
      setActive((i) => (i <= 0 ? flat.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (active >= 0 && flat[active]) {
        e.preventDefault();
        choose(flat[active]);
      }
    } else if (e.key === "Tab") {
      closePanel();
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setFocused(false);
      setActive(-1);
    }
  };

  const totalResults =
    results ? results.tracks.length + results.albums.length + results.artists.length + results.playlists.length + results.podcasts.length : 0;

  const activeDescendant =
    panelVisible && active >= 0 && flat[active] ? `${listId}-opt-${active}` : undefined;

  let optionIndex = -1;

  return (
    <div ref={containerRef} className="relative" onBlur={handleBlur}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          closePanel();
          inputRef.current?.blur();
          onSubmit();
        }}
        className="search-float flex items-center gap-2.5 rounded-full border border-line/80 bg-raised/75 px-3.5 shadow-panel backdrop-blur-xl transition-colors focus-within:border-accent/60 lg:px-4"
      >
        <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden />
        <label htmlFor={id} className="sr-only">
          Search songs, albums, artists and podcasts
        </label>
        <input
          ref={inputRef}
          id={id}
          type="search"
          role="combobox"
          aria-expanded={panelVisible}
          aria-controls={panelVisible ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendant}
          value={value}
          onChange={(e) => {
            setDismissed(false);
            onChange(e.target.value);
          }}
          onFocus={() => {
            setFocused(true);
            setDismissed(false);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search songs, artists, albums, podcasts"
          autoComplete="off"
          spellCheck={false}
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none lg:h-10"
        />
      </form>

      {panelVisible && (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          className="scroll-thin absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[min(68vh,430px)] overflow-y-auto rounded-xl border border-line/80 bg-surface/95 shadow-float backdrop-blur-xl"
        >
          {loading && !results ? (
            <div className="space-y-1 p-2" aria-busy="true" aria-label="Searching">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-2">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-md" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-2/5" />
                    <Skeleton className="h-2.5 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-start gap-2 px-4 py-4 text-sm">
              <p className="text-ink">Couldn’t load suggestions.</p>
              <p className="text-xs text-muted">{error}</p>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setAttempt((n) => n + 1)}
                className="btn-secondary mt-1 h-8 px-3 text-xs"
              >
                Try again
              </button>
            </div>
          ) : results && totalResults === 0 ? (
            <div className="px-4 py-5 text-center text-sm">
              <p className="font-semibold text-ink">No matches for “{trimmed}”</p>
              <p className="mt-1 text-xs text-muted">Try a song, artist or album name.</p>
            </div>
          ) : results ? (
            <>
              {groups.map((group) => (
                <div key={group.label} className="border-b border-line/50 py-1 last:border-b-0">
                  <div className="px-4 pb-1 pt-2 text-2xs font-semibold uppercase tracking-[0.14em] text-faint">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    optionIndex += 1;
                    const index = optionIndex;
                    const isActive = active === index;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        id={`${listId}-opt-${index}`}
                        data-option-index={index}
                        role="option"
                        aria-selected={isActive}
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => choose(item)}
                        className={`group flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                          isActive ? "bg-raised" : "hover:bg-raised"
                        }`}
                      >
                        <CoverArt
                          tone="violet"
                          imageUrl={item.imageUrl}
                          alt=""
                          rounded={item.kind === "artist" ? "rounded-full" : "rounded-md"}
                          className="h-9 w-9 shrink-0"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{item.title}</span>
                          <span className="block truncate text-xs text-muted">
                            {item.subtitle}
                            {item.kind === "song" ? " · Play now" : ""}
                          </span>
                        </span>
                        {item.kind === "song" && (
                          <Play
                            className={`h-3.5 w-3.5 shrink-0 fill-current text-accent transition-opacity ${
                              isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                            }`}
                            aria-hidden
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="border-t border-line/60 p-1">
                {(() => {
                  optionIndex += 1;
                  const index = optionIndex;
                  const isActive = active === index;
                  return (
                    <button
                      type="button"
                      id={`${listId}-opt-${index}`}
                      data-option-index={index}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(flat[flat.length - 1])}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold text-accent transition-colors ${
                        isActive ? "bg-raised" : "hover:bg-raised"
                      }`}
                    >
                      <span className="truncate">See all results for “{trimmed}”</span>
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </button>
                  );
                })()}
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
