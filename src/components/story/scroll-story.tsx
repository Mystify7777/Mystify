"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export interface StoryChapter {
  id: string;
  /** Short name for the chapter index. */
  navLabel: string;
  content: ReactNode;
}

/** Seven hues per tone, so neighbouring chapters read as different places. */
const HUES = {
  violet: [262, 250, 276, 236, 292, 222, 258],
  amber: [38, 30, 44, 26, 34, 42, 32],
} as const;
const STORY_HEIGHT = "min(75dvh, 720px)";

export type StoryTone = keyof typeof HUES;

const prefersReducedMotion = () =>
  document.documentElement.dataset.motion === "reduced" ||
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

const FOCUS: Record<StoryTone, string> = {
  violet: "focus-visible:outline-observatory-violet",
  amber: "focus-visible:outline-observatory-amber",
};

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * A cinematic scroll story. The reader scrolls this element, not the page,
 * so it lives happily inside a window. A sticky backdrop (stars drifting at
 * two speeds, a glow that changes with the chapter) sits behind the chapters.
 *
 * Motion is a layer on top, never the content: chapters are ordinary DOM, scroll
 * speed is untouched, and without scroll-driven animation support, or with
 * reduced motion (system setting or the motion toggle), the same chapters read
 * as a still page (see globals.css).
 */
export function ScrollStory({
  label,
  chapters,
  tone = "violet",
  height = STORY_HEIGHT,
}: {
  label: string;
  chapters: readonly StoryChapter[];
  /** Violet for Explorer's cinematic version, amber for Recruiter's calmer one. */
  tone?: StoryTone;
  /** How tall the scroll area is. A window that needs room for a bar says so. */
  height?: string;
}) {
  const hues = HUES[tone];
  const scroller = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);

  // The current chapter is the one nearest the middle of the scroll area.
  // Measured in pixels from the area itself, so it does not depend on how a
  // browser resolves percentage margins, and it holds at any window size.
  const measure = useCallback(() => {
    const root = scroller.current;
    if (!root) return;
    const box = root.getBoundingClientRect();
    const middle = box.top + root.clientHeight / 2;
    let best = 0;
    let bestGap = Infinity;
    refs.current.forEach((node, index) => {
      if (!node) return;
      const { top, bottom } = node.getBoundingClientRect();
      const gap =
        top <= middle && bottom >= middle
          ? 0
          : Math.min(Math.abs(top - middle), Math.abs(bottom - middle));
      if (gap < bestGap) {
        best = index;
        bestGap = gap;
      }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [measure, chapters.length]);

  // Scrolls this area only. scrollIntoView would also move every scrolling
  // ancestor, including the page behind the window.
  const goTo = (index: number) => {
    const root = scroller.current;
    const node = refs.current[index];
    if (!root || !node) return;
    // Stop just below the sticky index, so a chapter's first line is not
    // hidden under it.
    const stickyNav = root.querySelector("[data-story-nav]");
    const clearance = stickyNav?.getBoundingClientRect().height ?? 0;
    const top =
      node.getBoundingClientRect().top -
      root.getBoundingClientRect().top +
      root.scrollTop -
      clearance;
    root.scrollTo({
      top,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={label}
      tabIndex={0}
      data-story=""
      data-active={active}
      data-tone={tone}
      style={{ "--story-height": height } as CSSProperties}
      className={`story relative h-[var(--story-height)] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-observatory-surface focus-visible:outline focus-visible:outline-2 ${FOCUS[tone]}`}
    >
      <div aria-hidden="true" className="story-stage">
        <div className="story-stars" />
        <div className="story-stars story-stars--far" />
        {chapters.map((chapter, index) => (
          <div
            key={chapter.id}
            className="story-glow"
            data-on={index === active}
            style={
              { "--story-hue": hues[index % hues.length] } as CSSProperties
            }
          />
        ))}
      </div>

      <nav
        data-story-nav=""
        aria-label={`${label} chapters`}
        className="sticky top-0 z-10 flex items-center justify-center gap-3 py-2"
      >
        <span className="flex gap-1">
          {chapters.map((chapter, index) => (
            <button
              key={chapter.id}
              type="button"
              aria-label={chapter.navLabel}
              aria-current={index === active ? "step" : undefined}
              title={chapter.navLabel}
              className={`grid h-6 w-6 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 ${FOCUS[tone]}`}
              onClick={() => goTo(index)}
            >
              <span
                className={`block h-1.5 rounded-full bg-observatory-ink transition-all ${
                  index === active ? "w-4 opacity-90" : "w-1.5 opacity-30"
                }`}
              />
            </button>
          ))}
        </span>
        <span
          data-story-progress=""
          className="font-mono text-[11px] tabular-nums text-observatory-muted"
        >
          {pad(active + 1)} / {pad(chapters.length)}
        </span>
      </nav>

      <ol className="relative list-none">
        {chapters.map((chapter, index) => (
          <li
            key={chapter.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            data-chapter={chapter.id}
            style={
              { "--story-hue": hues[index % hues.length] } as CSSProperties
            }
            className="flex min-h-[var(--story-height)] items-center px-6 py-16 sm:px-12"
          >
            <div className="story-reveal mx-auto w-full max-w-xl">
              {chapter.content}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
