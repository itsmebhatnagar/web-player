import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { CoverTone } from "../types";
import { CoverArt } from "./CoverArt";
import { Skeleton } from "./States";

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  tone?: CoverTone;
  variant?: number;
  to: string;
}

const AUTOPLAY_MS = 5500;

export function HomeHero({
  greeting,
  slides,
  onPlay,
}: {
  greeting: string;
  slides: HeroSlide[];
  onPlay?: (slide: HeroSlide) => void;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const indexRef = useRef(index);
  indexRef.current = index;

  const go = useCallback(
    (dir: 1 | -1) => {
      if (count < 2) return;
      setIndex((i) => (i + dir + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;
  const active = slides[Math.min(index, count - 1)];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative overflow-hidden rounded-xl bg-surface shadow-panel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Backdrop: the active cover, blurred and dimmed, so each slide carries its own mood. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {active && (
          <CoverArt
            key={`bg-${active.id}`}
            tone={active.tone}
            variant={active.variant}
            imageUrl={active.imageUrl}
            alt=""
            className="hero-fade h-full w-full scale-110 blur-3xl"
            rounded="rounded-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-bg/85 via-bg/65 to-bg/30" />
      </div>

      <div className="relative grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_220px] md:items-center lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-3xl 2xl:text-5xl">
            {greeting}
          </h1>

          <div key={active?.id} className="hero-slide mt-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Featured</p>
            <Link to={active.to} className="mt-1.5 block">
              <p className="break-words text-xl font-bold leading-tight tracking-tight text-ink hover:underline sm:text-2xl">
                {active.title}
              </p>
            </Link>
            <p className="mt-1 break-words text-sm text-muted">{active.subtitle}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-primary"
              disabled={!onPlay}
              onClick={() => active && onPlay?.(active)}
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Play
            </button>
            <Link to={active.to} className="btn-secondary">
              Open
            </Link>

            {count > 1 && (
              <div className="ml-auto flex items-center gap-1.5 sm:ml-4">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous slide"
                  className="icon-btn h-8 min-h-8 w-8 min-w-8"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5 px-1">
                  {slides.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-label={`Show ${s.title}`}
                      aria-current={i === index}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === index ? "w-5 bg-ink" : "w-1.5 bg-ink/35 hover:bg-ink/60"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next slide"
                  className="icon-btn h-8 min-h-8 w-8 min-w-8"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        <Link
          to={active.to}
          className="group relative mx-auto hidden w-full max-w-[260px] md:block"
          aria-label={`Open ${active.title}`}
        >
          {slides.map((slide, i) => (
            <CoverArt
              key={slide.id}
              tone={slide.tone}
              variant={slide.variant}
              imageUrl={slide.imageUrl}
              alt={slide.title}
              className={`aspect-square w-full transition-all duration-500 ease-out ${
                i === index
                  ? "relative z-10 scale-100 opacity-100"
                  : "pointer-events-none absolute inset-0 z-0 scale-95 opacity-0"
              }`}
            />
          ))}
          <span className="absolute bottom-3 right-3 z-20 grid h-11 w-11 translate-y-1 place-items-center rounded-full bg-accent-solid text-on-accent opacity-0 shadow-float transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </Link>
      </div>
    </section>
  );
}

/** Same footprint as HomeHero so the greeting paints instantly and the slide swaps in without layout shift. */
export function HomeHeroSkeleton({ greeting }: { greeting: string }) {
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      aria-busy="true"
      className="relative overflow-hidden rounded-xl bg-surface shadow-panel"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="h-full w-full scale-110 bg-gradient-to-br from-accent/25 via-raised to-surface blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-r from-bg/85 via-bg/65 to-bg/30" />
      </div>

      <div className="relative grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_220px] md:items-center lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-3xl 2xl:text-5xl">
            {greeting}
          </h1>
          <div className="mt-6 space-y-2" role="status" aria-label="Loading featured release">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-56 max-w-[80%]" />
            <Skeleton className="h-3.5 w-36 max-w-[60%]" />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
          </div>
        </div>
        <div className="mx-auto hidden w-full max-w-[260px] md:block">
          <Skeleton className="aspect-square w-full rounded-xl" />
        </div>
      </div>
    </section>
  );
}
