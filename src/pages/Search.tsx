import { Search as SearchIcon } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CoverArt } from "../components/CoverArt";
import { Page } from "../components/Page";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";
import type { BrowseCategory } from "../types";

const FALLBACK_CATEGORIES: BrowseCategory[] = [
  { id: "top-hits", title: "Top Hits" },
  { id: "bollywood", title: "Bollywood" },
  { id: "punjabi", title: "Punjabi" },
  { id: "lofi", title: "Lo-Fi" },
  { id: "indie", title: "Indie" },
  { id: "podcasts", title: "Podcasts" },
  { id: "romance", title: "Romance" },
  { id: "workout", title: "Workout" },
];

export function Search() {
  const [q, setQ] = useState("");
  const [categories, setCategories] = useState<BrowseCategory[]>(FALLBACK_CATEGORIES);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getHome()
      .then((feed) => {
        if (feed.browseCategories.length > 0) {
          setCategories(feed.browseCategories);
        }
      })
      .catch(() => {});
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search/results?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <Page>
      <h1 className="text-3xl font-extrabold">Search</h1>
      <form onSubmit={onSubmit} className="relative mt-5 max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Artists, songs, albums, playlists, podcasts"
          className="w-full rounded-full bg-ink-800 py-3 pl-11 pr-4 text-sm outline-none ring-1 ring-white/5 focus:ring-pulse-500"
        />
      </form>
      <h2 className="mb-3 mt-8 text-lg font-bold">Browse all</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => {
          const isPodcast = c.id.toLowerCase() === "podcasts" || c.title.toLowerCase() === "podcasts";
          const t = toneFromKey(c.id || c.title);
          return (
            <Link
              key={c.id}
              to={isPodcast ? "/podcasts" : `/search/results?q=${encodeURIComponent(c.title)}`}
              className="relative h-28 overflow-hidden rounded-2xl bg-ink-800 p-4 transition hover:bg-ink-700"
            >
              <span className="relative z-20 text-lg font-bold drop-shadow">{c.title}</span>
              <CoverArt
                tone={t.tone}
                variant={t.variant}
                imageUrl={c.imageUrl}
                alt={c.title}
                className="absolute -bottom-4 -right-4 h-24 w-24 rotate-12 opacity-90"
              />
            </Link>
          );
        })}
      </div>
    </Page>
  );
}
