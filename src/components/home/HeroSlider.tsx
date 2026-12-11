"use client";

import dynamic from "next/dynamic";
import { startTransition, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import HeroSlide, { type HeroSlideData } from "./HeroSlide";
import { loadMotionFeatures } from "@/components/motion/load-features";
import { useMediaQuery } from "@/components/useMediaQuery";

// The sheet is only needed after a tap on the wings slide: keep it out of the first-load bundle,
// and start fetching it as soon as the pointer or focus reaches that button.
const loadSheet = () => import("./WingsSoonSheet");
const WingsSoonSheet = dynamic(loadSheet);

const REDUCED = "(prefers-reduced-motion: reduce)";

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Moves each slide's garnishes (`[data-rate]`) sideways as the slides scroll, so they lead and trail their
 * slide: a sprite is offset by -local × rate × 100vw, where local is -1 while its slide waits to the right,
 * 0 centred and 1 once swiped past. Transform only, at most once per frame; nothing on the server.
 */
function trackParallax(root: HTMLElement): () => void {
  const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-index]"));
  const sprites = slides.flatMap((slide) =>
    Array.from(slide.querySelectorAll<HTMLElement>("[data-rate]"), (el) => ({
      el,
      index: Number(slide.dataset.index),
      rate: Number(el.dataset.rate),
    })),
  );
  let frame = 0;
  const update = () => {
    frame = 0;
    const max = root.scrollWidth - root.clientWidth;
    const position = max > 0 ? (root.scrollLeft / max) * (slides.length - 1) : 0;
    for (const s of sprites) {
      const x = round(-(position - s.index) * s.rate * 100);
      s.el.style.transform = x === 0 ? "" : `translateX(${x}vw)`;
    }
  };
  const onScroll = () => {
    frame ||= requestAnimationFrame(update);
  };
  update();
  root.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  return () => {
    cancelAnimationFrame(frame);
    root.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    for (const s of sprites) s.el.style.transform = "";
  };
}

/**
 * Full-width, swipeable hero. Native scroll-snap does the swiping (so it works before hydration and without JS);
 * JS adds the dots, desktop arrows, parallax sprites and per-slide tilt.
 */
export default function HeroSlider({ slides }: { slides: HeroSlideData[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [sheetMounted, setSheetMounted] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Slides 2+ sit just off screen, well inside the browser's lazy-load distance, so `loading="lazy"` alone would
  // still fetch them at first paint and compete with the first slide's photo. They render their photos only
  // once the visitor shows interest in the slider: a pointer over or on it, focus inside it (keyboard), or a
  // scroll (swipe, dots, arrows). False on the server and the first client render, so hydration matches.
  const [showAllArt, setShowAllArt] = useState(false);
  const wantArt = useCallback(() => setShowAllArt(true), []);

  // Parallax garnishes, off with reduced motion (and on the server). Re-collected once the deferred garnishes mount.
  const reduce = useMediaQuery(REDUCED);
  useEffect(() => {
    const root = scroller.current;
    if (!root || reduce) return;
    return trackParallax(root);
  }, [reduce, showAllArt]);

  // The active dot follows whichever slide is mostly in view.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.intersectionRatio >= 0.6) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 },
    );
    for (const el of root.querySelectorAll<HTMLElement>("[data-index]")) io.observe(el);
    return () => io.disconnect();
  }, []);

  const goTo = useCallback((i: number) => {
    const root = scroller.current;
    if (!root) return;
    const behavior = window.matchMedia(REDUCED).matches ? "instant" : "smooth";
    root.scrollTo({ left: i * root.clientWidth, behavior });
  }, []);

  const onDot = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    e.preventDefault();
    goTo(i);
  };

  // The wings button itself, recorded on click (Safari doesn't focus buttons on click, so activeElement won't do).
  const wingsTrigger = useRef<HTMLElement | null>(null);
  const openWings = useCallback((trigger: HTMLElement) => {
    wingsTrigger.current = trigger;
    startTransition(() => {
      setSheetMounted(true);
      setSheetOpen(true);
    });
  }, []);
  const closeWings = useCallback(() => setSheetOpen(false), []);
  const preloadWings = useCallback(() => {
    void loadSheet();
    void loadMotionFeatures();
  }, []);

  const count = slides.length;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Build your own"
      className="relative"
      onPointerEnter={showAllArt ? undefined : wantArt}
      onPointerDown={showAllArt ? undefined : wantArt}
      onFocus={showAllArt ? undefined : wantArt}
    >
      <div
        ref={scroller}
        onScroll={showAllArt ? undefined : wantArt}
        className="flex h-[calc(100svh-10rem)] min-h-[30rem] snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] md:h-[calc(100svh-3.5rem-4.5rem)] md:max-h-[46rem] md:min-h-[34rem] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div key={slide.id} data-index={i} className="h-full w-full shrink-0 snap-center snap-always">
            <HeroSlide
              slide={slide}
              index={i}
              count={count}
              active={i === active}
              deferArt={i > 0 && !showAllArt}
              onWings={openWings}
              onWingsIntent={preloadWings}
            />
          </div>
        ))}
      </div>

      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 md:h-18 lg:px-8">
        <div className="flex items-center">
          {slides.map((slide, i) => (
            <a
              key={slide.id}
              href={`#hero-${slide.id}`}
              onClick={(e) => onDot(e, i)}
              aria-label={`Slide ${i + 1} of ${count}: ${slide.id[0].toUpperCase()}${slide.id.slice(1)}`}
              aria-current={i === active ? "true" : undefined}
              className="group grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-tomato"
            >
              <span
                // Fixed-size pill that scales on x (a transform), so the active dot stretches without layout work.
                className={`block h-2 w-6 origin-center rounded-full transition-[scale,background-color] duration-300 motion-reduce:transition-none ${
                  i === active ? "scale-x-100 bg-tomato" : "scale-x-[0.3333] bg-espresso/25 group-hover:bg-espresso/45"
                }`}
              />
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <ArrowButton label="Previous slide" disabled={active === 0} onClick={() => goTo(active - 1)} flip />
          <ArrowButton label="Next slide" disabled={active === count - 1} onClick={() => goTo(active + 1)} />
        </div>
      </div>

      {sheetMounted && <WingsSoonSheet open={sheetOpen} onClose={closeWings} returnFocusTo={wingsTrigger} />}
    </section>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  flip,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  flip?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      // aria-disabled rather than disabled: a focused arrow that reaches the end keeps focus.
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className="grid size-12 place-items-center rounded-full border border-espresso/15 text-espresso transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent motion-reduce:transition-none"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className={`size-5 fill-none stroke-current ${flip ? "-scale-x-100" : ""}`}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
