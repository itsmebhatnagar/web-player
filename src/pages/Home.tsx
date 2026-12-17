import { Play, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlbumCard, TrackCard } from "../components/AlbumCard";
import { CardRail, RailItem } from "../components/CardRail";
import { HomeHero, HomeHeroSkeleton, type HeroSlide } from "../components/HomeHero";
import { Page } from "../components/Page";
import { Section } from "../components/Section";
import { CardGridSkeleton, EmptyState, ErrorState, RowSkeleton, Skeleton } from "../components/States";
import { TrackRow } from "../components/TrackRow";
import { usePlayer } from "../context/PlayerContext";
import { api } from "../lib/api";
import { toneFromKey } from "../lib/format";
import type { HomeFeed } from "../types";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const FEED_CACHE_KEY = "paradox:home-feed:v1";

function readCachedFeed(): HomeFeed | null {
  try {
    const raw = window.localStorage.getItem(FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { feed?: HomeFeed };
    return parsed?.feed && Array.isArray(parsed.feed.newAlbums) ? parsed.feed : null;
  } catch {
    return null;
  }
}

function writeCachedFeed(feed: HomeFeed) {
  try {
    window.localStorage.setItem(FEED_CACHE_KEY, JSON.stringify({ at: Date.now(), feed }));
  } catch {
    // Storage full or blocked; the feed still works without the cache.
  }
}

export function Home() {
  const {
    recommendations,
    recommendationsLoading,
    recommendationsError,
    refreshRecommendations,
    playQueue,
    user,
  } = usePlayer();
  const [cachedFeed] = useState(readCachedFeed);
  const [feed, setFeed] = useState<HomeFeed | null>(cachedFeed);
  const [loading, setLoading] = useState(!cachedFeed);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .getHome()
      .then((next) => {
        setFeed(next);
        writeCachedFeed(next);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load home feed"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const firstMix = recommendations?.sections[0];
  const startTrack = firstMix?.tracks[0] ?? feed?.trendingSongs?.[0];
  const startQueue = firstMix?.tracks?.length
    ? firstMix.tracks
    : (feed?.trendingSongs ?? []).slice(0, 12);

  const heroAlbums = [
    ...(feed?.featuredAlbum ? [feed.featuredAlbum] : []),
    ...(feed?.newAlbums ?? []),
  ].filter((album, i, all) => album.id && all.findIndex((a) => a.id === album.id) === i).slice(0, 5);

  const heroSlides: HeroSlide[] = heroAlbums.map((album) => {
    const tone = toneFromKey(album.id || album.title);
    return {
      id: album.id,
      title: album.title,
      subtitle: album.artistName,
      imageUrl: album.imageUrl,
      tone: tone.tone,
      variant: tone.variant,
      to: `/album/${album.id}`,
    };
  });

  return (
    <Page>
      {heroSlides.length > 0 ? (
        <HomeHero
          greeting={`${greeting()}${user ? `, ${user.name.split(" ")[0]}` : ""}`}
          slides={heroSlides}
          onPlay={(slide) => {
            api
              .getAlbum(slide.id)
              .then((album) => {
                if (album.tracks.length > 0) void playQueue(album.tracks, album.tracks[0].id);
              })
              .catch(() => {
                if (startTrack) void playQueue(startQueue, startTrack.id);
              });
          }}
        />
      ) : (
        <HomeHeroSkeleton greeting={`${greeting()}${user ? `, ${user.name.split(" ")[0]}` : ""}`} />
      )}

      {/* Made for you — the recommendation engine, with its reasons shown inline. */}
      <Section
        title="Made for you"
        action={
          recommendations ? (
            <button
              type="button"
              className="icon-btn"
              onClick={() => void refreshRecommendations(true)}
              disabled={recommendationsLoading}
              aria-label="Rebuild recommendations"
              title="Rebuild recommendations"
            >
              <RefreshCw className={`h-4 w-4 ${recommendationsLoading ? "animate-spin" : ""}`} />
            </button>
          ) : undefined
        }
      >
        {recommendationsLoading && !recommendations ? (
          <div role="status" aria-label="Loading recommendations">
            <Skeleton className="h-4 w-64" />
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <RowSkeleton rows={4} />
              <RowSkeleton rows={4} />
            </div>
          </div>
        ) : recommendationsError && !recommendations ? (
          <ErrorState message={recommendationsError} onRetry={() => void refreshRecommendations(true)} />
        ) : recommendations && recommendations.sections.length > 0 ? (
          <div className="space-y-7">
            {recommendations.sections.map((section) => (
              <div key={section.id}>
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <h3 className="text-lg font-bold tracking-tight text-ink">{section.title}</h3>
                  <button
                    type="button"
                    onClick={() => void playQueue(section.tracks)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-raised px-3.5 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-line-strong/40"
                  >
                    <Play className="h-3 w-3 fill-current" /> Play mix
                  </button>
                </div>
                <CardRail label={section.title}>
                  {section.tracks.slice(0, 12).map((track) => (
                    <RailItem key={track.id}>
                      <TrackCard track={track} />
                    </RailItem>
                  ))}
                </CardRail>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="No mixes yet"
            hint="Play a few tracks and they'll show up here."
            action={
              <button type="button" className="btn-secondary" onClick={() => void refreshRecommendations(true)}>
                Rebuild mixes
              </button>
            }
          />
        )}
      </Section>

      {/* Trending */}
      <Section
        title="Trending"
        action={
          <Link to="/search" className="rounded-full bg-raised px-3.5 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-line-strong/40">
            Find more
          </Link>
        }
      >
        {loading && !feed ? (
          <RowSkeleton rows={5} />
        ) : error && !feed ? (
          <ErrorState message={error} onRetry={loadFeed} />
        ) : feed && feed.trendingSongs.length > 0 ? (
          <div className="panel p-2 sm:p-3">
            {feed.trendingSongs.slice(0, 6).map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} queue={feed.trendingSongs.slice(0, 12)} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Play className="h-5 w-5" />} title="Nothing trending" hint="Search for an artist to start playing." />
        )}
      </Section>

      {/* New releases */}
      <Section title="New albums">
        {loading && !feed ? (
          <CardGridSkeleton count={5} />
        ) : error && !feed ? (
          <ErrorState message={error} onRetry={loadFeed} />
        ) : feed && feed.newAlbums.length > 0 ? (
          <CardRail label="New albums">
            {feed.newAlbums.slice(0, 10).map((album) => (
              <RailItem key={album.id}>
                <AlbumCard
                  to={`/album/${album.id}`}
                  title={album.title}
                  subtitle={album.artistName}
                  imageUrl={album.imageUrl}
                />
              </RailItem>
            ))}
          </CardRail>
        ) : (
          <EmptyState icon={<Play className="h-5 w-5" />} title="No new albums" hint="Check back later." />
        )}
      </Section>

      {!loading && !error && feed && feed.topPlaylists.length > 0 && (
        <Section title="Playlists">
          <CardRail label="Playlists">
            {feed.topPlaylists.slice(0, 10).map((pl) => (
              <RailItem key={pl.id}>
                <AlbumCard
                  to={`/playlist/${pl.id}`}
                  title={pl.title}
                  subtitle={pl.owner}
                  imageUrl={pl.imageUrl}
                />
              </RailItem>
            ))}
          </CardRail>
        </Section>
      )}

      {feed && feed.browseCategories.length > 0 && (
        <Section title="Browse">
          <div className="flex flex-wrap gap-2">
            {feed.browseCategories.slice(0, 18).map((cat) => (
              <Link
                key={cat.id}
                to={`/search/results?q=${encodeURIComponent(cat.title)}`}
                className="inline-flex min-h-[2.25rem] items-center rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-accent-ink"
              >
                {cat.title}
              </Link>
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}
