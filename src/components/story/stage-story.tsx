"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { useMotionAllowed } from "@/components/motion/use-motion-allowed";
import "./stage-story.css";
import type { StoryChapter, StoryTone } from "./scroll-story";

export interface StageChapter extends StoryChapter {
  /** A large faint word that runs ahead of the chapter. Decoration only. */
  watermark?: string;
}

const HUES = {
  violet: [262, 250, 276, 236, 292, 222, 258],
  amber: [38, 30, 44, 26, 34, 42, 32],
} as const;

const FOCUS: Record<StoryTone, string> = {
  violet: "focus-visible:outline-observatory-violet",
  amber: "focus-visible:outline-observatory-amber",
};

const pad = (value: number) => String(value).padStart(2, "0");

const ROOMY = "(min-width: 640px)";

function subscribeRoomy(onChange: () => void) {
  const media = window.matchMedia?.(ROOMY);
  media?.addEventListener?.("change", onChange);
  return () => media?.removeEventListener?.("change", onChange);
}

/**
 * Whether to stage a story: motion is allowed and the screen has room. Anyone
 * else gets the still, scrolling ScrollStory.
 */
export function useStage() {
  const motion = useMotionAllowed();
  const roomy = useSyncExternalStore(
    subscribeRoomy,
    () => window.matchMedia?.(ROOMY).matches === true,
    () => false,
  );
  return motion && roomy;
}

/**
 * The story as a stage instead of a page. The chapters stay put and scrolling
 * decides which one is on: the one leaving falls back to one side while the
 * next is led in from the other. Scrolling back reverses both.
 *
 * "slide" hands over sideways. "depth" travels forward: the one leaving passes
 * the reader, the next rises out of the distance, and a ring is added for each
 * chapter reached.
 *
 * Only for readers who allow motion; ScrollStory is the still version.
 */
export function StageStory({
  label,
  chapters,
  tone = "violet",
  height,
  variant = "slide",
}: {
  variant?: "slide" | "depth";
  label: string;
  chapters: readonly StageChapter[];
  tone?: StoryTone;
  height: string;
}) {
  const hues = HUES[tone];
  const scroller = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const layers = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const current = useRef(active);
  current.current = active;

  const stepHeight = () => steps.current[0]?.offsetHeight ?? 0;

  const measure = useCallback(() => {
    const root = scroller.current;
    const step = stepHeight();
    if (!root || root.clientHeight === 0 || step === 0) return;
    setActive(
      Math.min(
        chapters.length - 1,
        Math.max(0, Math.round(root.scrollTop / step)),
      ),
    );
  }, [chapters.length]);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    // A hidden window forgets its scroll position; put the reader back.
    let hidden = root.clientHeight === 0;
    const watch =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            const nowHidden = root.clientHeight === 0;
            if (hidden && !nowHidden)
              root.scrollTop = current.current * stepHeight();
            hidden = nowHidden;
          });
    watch?.observe(root);
    return () => {
      cancelAnimationFrame(frame);
      watch?.disconnect();
      root.removeEventListener("scroll", onScroll);
    };
  }, [measure]);

  // Chapters off stage cannot be reached by keyboard or assistive technology.
  useEffect(() => {
    layers.current.forEach((layer, index) => {
      layer?.toggleAttribute("inert", index !== active);
      if (layer && index === active) layer.scrollTop = 0;
    });
  }, [active, chapters.length]);

  const goTo = (index: number) => {
    // Keep focus in the story: the control used may be about to go off stage.
    scroller.current?.focus({ preventScroll: true });
    scroller.current?.scrollTo({
      top: index * stepHeight(),
      behavior: "smooth",
    });
  };

  const next = chapters[active + 1];
  const watermark = chapters[active]?.watermark;

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={label}
      tabIndex={0}
      data-story=""
      data-stage=""
      data-variant={variant}
      data-active={active}
      data-tone={tone}
      style={{ "--story-height": height } as CSSProperties}
      className={`story stage relative h-[var(--story-height)] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-observatory-surface focus-visible:outline focus-visible:outline-2 ${FOCUS[tone]}`}
    >
      <div className="stage-pin">
        <div aria-hidden="true" className="absolute inset-0">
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
          {watermark ? (
            <p key={watermark} className="stage-watermark">
              {watermark}
            </p>
          ) : null}
          {variant === "depth" ? (
            <div className="stage-rings">
              {chapters.map((chapter, index) => (
                <span
                  key={chapter.id}
                  data-reached={index <= active}
                  style={
                    {
                      "--ring": index - active,
                      "--story-hue": hues[index % hues.length],
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          ) : null}
          {/* Remounted on each change, so it runs ahead of the arrival. */}
          <span
            key={active}
            className="stage-beam"
            style={
              { "--story-hue": hues[active % hues.length] } as CSSProperties
            }
          />
        </div>

        <nav
          data-story-nav=""
          aria-label={`${label} chapters`}
          className="relative z-10 flex shrink-0 items-center justify-center gap-3 py-2"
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

        <ol className="relative min-h-0 flex-1 list-none">
          {chapters.map((chapter, index) => (
            <li
              key={chapter.id}
              ref={(node) => {
                layers.current[index] = node;
              }}
              data-chapter={chapter.id}
              data-phase={
                index === active ? "on" : index < active ? "out" : "next"
              }
              style={
                { "--story-hue": hues[index % hues.length] } as CSSProperties
              }
              className="stage-layer absolute inset-0 flex overflow-y-auto px-6 py-3 sm:px-12"
            >
              <div
                className={`m-auto w-full ${chapter.wide ? "max-w-4xl" : "max-w-xl"}`}
              >
                {chapter.content}
              </div>
            </li>
          ))}
        </ol>

        <div className="relative z-10 flex h-9 shrink-0 items-center justify-center">
          {next ? (
            <button
              key={next.id}
              type="button"
              onClick={() => goTo(active + 1)}
              className={`stage-cue rounded-lg px-3 py-1 font-mono text-[11px] text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 ${FOCUS[tone]}`}
            >
              Next: {next.navLabel} <span aria-hidden="true">↓</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Scroll distance, one stop per chapter. */}
      <div aria-hidden="true">
        {chapters.map((chapter, index) => (
          <div
            key={chapter.id}
            ref={(node) => {
              steps.current[index] = node;
            }}
            className="stage-step"
          />
        ))}
      </div>
    </div>
  );
}
