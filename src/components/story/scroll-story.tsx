"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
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
  /** Room for a wide layout (media beside text). Default: a narrow column. */
  wide?: boolean;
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
  namedControls = false,
  label,
  chapters,
  tone = "violet",
  height = STORY_HEIGHT,
  request,
  onActiveChange,
}: {
  namedControls?: boolean;
  label: string;
  chapters: readonly StoryChapter[];
  /** Violet for Explorer's cinematic version, amber for Recruiter's calmer one. */
  tone?: StoryTone;
  /** How tall the scroll area is. A window that needs room for a bar says so. */
  height?: string;
  /**
   * A chapter to be on. The first one is where the story opens, with no
   * scrolling to see; a later one scrolls there. A new object each time, so
   * asking for the chapter already asked for still counts. An id the story
   * does not have is ignored.
   */
  request?: { id: string };
  /** The reader moved to another chapter. Not called for the one it opened on. */
  onActiveChange?: (chapterId: string) => void;
}) {
  const hues = HUES[tone];
  const scroller = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const indexOf = (id?: string) =>
    id === undefined ? -1 : chapters.findIndex((chapter) => chapter.id === id);
  // Start on the requested chapter, so the first render is already right and
  // nothing is reported for where the story opened.
  const [active, setActive] = useState(() => Math.max(0, indexOf(request?.id)));
  // The chapter last settled on, so only a move away from it is reported.
  const settled = useRef(active);

  // The current chapter is the one nearest the middle of the scroll area.
  // Measured in pixels from the area itself, so it does not depend on how a
  // browser resolves percentage margins, and it holds at any window size.
  const measure = useCallback(() => {
    const root = scroller.current;
    // A hidden story (a suspended window) has no layout to measure, and would
    // report whichever chapter the zeros happen to favour.
    if (!root || root.clientHeight === 0) return;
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
  const goTo = (index: number, instant = false) => {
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
      behavior: instant || prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  // A browser forgets the scroll position of something that was hidden. When
  // the story is shown again, put the reader back on their chapter.
  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  useEffect(() => {
    const root = scroller.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    let hidden = root.clientHeight === 0;
    const watch = new ResizeObserver(() => {
      const nowHidden = root.clientHeight === 0;
      if (hidden && !nowHidden) goToRef.current(settled.current, true);
      hidden = nowHidden;
    });
    watch.observe(root);
    return () => watch.disconnect();
  }, []);

  // Open on the requested chapter before the first paint, so there is no
  // visible jump from the top.
  const opened = useRef(false);
  const handled = useRef<{ id: string } | undefined>(undefined);
  useLayoutEffect(() => {
    if (!request || handled.current === request) return;
    const index = indexOf(request.id);
    const first = !opened.current;
    opened.current = true;
    handled.current = request;
    if (index < 0) return;
    goTo(index, first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);
  useLayoutEffect(() => {
    opened.current = true;
  }, []);

  useEffect(() => {
    if (active === settled.current) return;
    settled.current = active;
    const chapter = chapters[active];
    if (chapter) onActiveChange?.(chapter.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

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
        {namedControls ? (
          <div className="flex w-full items-center gap-1 bg-observatory-surface px-2">
            <button
              className="min-h-11 min-w-11 disabled:opacity-40"
              aria-label="Previous chapter"
              disabled={active === 0}
              onClick={() => goTo(active - 1)}
            >
              ←
            </button>
            <select
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/20 bg-observatory-panel px-2 text-base"
              aria-label="Chapter contents"
              value={active}
              onChange={(event) => goTo(Number(event.target.value), true)}
            >
              {chapters.map((chapter, i) => (
                <option key={chapter.id} value={i}>
                  {i + 1}. {chapter.navLabel}
                </option>
              ))}
            </select>
            <button
              className="min-h-11 min-w-11 disabled:opacity-40"
              aria-label="Next chapter"
              disabled={active === chapters.length - 1}
              onClick={() => goTo(active + 1)}
            >
              →
            </button>
          </div>
        ) : (
          <>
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
          </>
        )}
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
            <div
              className={`story-reveal mx-auto w-full ${
                chapter.wide ? "max-w-4xl" : "max-w-xl"
              }`}
            >
              {chapter.content}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
