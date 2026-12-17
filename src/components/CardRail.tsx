import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export function CardRail({ children, label }: { children: React.ReactNode; label?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update, children]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const amount = Math.max(el.clientWidth * 0.7, 200);
    el.scrollBy({ left: dir * amount, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="group/rail relative" role="group" aria-label={label}>
      <div
        ref={scrollerRef}
        onScroll={update}
        className="rail-scroll flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2"
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => scrollByPage(-1)}
        aria-label={label ? `Previous in ${label}` : "Scroll left"}
        className={`absolute left-0 top-[38%] hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-bg/85 text-ink shadow-float backdrop-blur transition-opacity duration-200 hover:bg-raised sm:grid ${
          canLeft ? "opacity-0 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => scrollByPage(1)}
        aria-label={label ? `Next in ${label}` : "Scroll right"}
        className={`absolute right-0 top-[38%] hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-bg/85 text-ink shadow-float backdrop-blur transition-opacity duration-200 hover:bg-raised sm:grid ${
          canRight ? "opacity-0 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

export function RailItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`w-[156px] shrink-0 snap-start sm:w-[176px] ${className}`}>{children}</div>;
}
