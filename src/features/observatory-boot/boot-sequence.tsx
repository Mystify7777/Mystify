"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  GREETING_VISIBLE_COUNT,
  getGreetingFocus,
} from "@/features/observatory-boot/boot-geometry";
import {
  getNextObservatoryBootStage,
  getObservatoryBootDuration,
  scheduleObservatoryBootTransition,
  type ObservatoryBootStage,
} from "@/features/observatory-boot/boot-state";
import { SignatureNumber } from "@/features/observatory-boot/signature-number";
import { SIGNATURE_PATHS } from "@/features/observatory-boot/signature-paths";

const GREETINGS = [
  "HELLO",
  "नमस्ते",
  "BONJOUR",
  "HOLA",
  "こんにちは",
  "你好",
  "CIAO",
  "OLÁ",
  "SALVE",
] as const;
const GREETING_SPEED_PX_PER_SECOND = 44;

/**
 * Five greetings are always in view, the third being the focus. Every greeting
 * occupies an equal slot of 1/GREETING_VISIBLE_COUNT of the clip's inline size
 * (a container query unit, so it tracks the clip at any viewport), and the font
 * size scales with the slot so the widest greeting still fits inside it.
 */
const GREETING_SLOT_STYLE = {
  width: `${100 / GREETING_VISIBLE_COUNT}cqw`,
} as const;
const GREETING_SLOT_CLASS =
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-mono tracking-[0.08em] [font-size:clamp(9px,3.2cqw,18px)] sm:tracking-[0.12em]";

interface ObservatoryBootSequenceProps {
  onComplete: () => void;
}

function IdentityAnimation({
  stage,
  reducedMotion,
  progress,
}: {
  stage: ObservatoryBootStage;
  reducedMotion: boolean;
  progress: number;
}) {
  const started = stage !== "INITIALIZING";
  // Each letter is outlined, then inked, slightly after the one before it.
  const timing = (duration: number, delay: number) =>
    reducedMotion
      ? { duration: 0.01 }
      : { duration, delay, ease: "easeInOut" as const };

  return (
    <div className="relative flex w-full items-center justify-center">
      {[0, 1].map((ripple) => (
        <motion.div
          key={ripple}
          aria-hidden="true"
          className="absolute h-24 w-24 rounded-full border border-observatory-amber/70 sm:h-32 sm:w-32"
          initial={{ opacity: 0, scale: 0.35 }}
          animate={
            stage === "INITIALIZING" && !reducedMotion
              ? { opacity: [0, 0.5, 0], scale: [0.35, 1.15, 2.2] }
              : { opacity: 0, scale: 2.2 }
          }
          transition={{
            duration: reducedMotion ? 0.01 : 0.6,
            delay: reducedMotion ? 0 : ripple * 0.15,
            ease: "easeOut",
          }}
        />
      ))}

      <div className="relative w-full max-w-[38rem] px-2 sm:px-0">
        <svg
          viewBox="0 0 560 240"
          role="img"
          aria-label="Mystify 7777"
          className="mx-auto h-auto max-h-[40svh] w-full overflow-visible"
        >
          {SIGNATURE_PATHS.map((d, index) => (
            <motion.path
              key={index}
              d={d}
              fill="var(--observatory-amber)"
              stroke="var(--observatory-amber)"
              strokeWidth={1.1}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0, fillOpacity: 0 }}
              animate={
                started
                  ? { pathLength: 1, opacity: 1, fillOpacity: 1 }
                  : { pathLength: 0, opacity: 0, fillOpacity: 0 }
              }
              transition={{
                // The last letter is inked about 3.6s in; the rest is a hold.
                pathLength: timing(1.2, index * 0.24),
                opacity: timing(0.1, index * 0.24),
                fillOpacity: timing(0.8, 1.0 + index * 0.24),
              }}
            />
          ))}
          <SignatureNumber
            // Full motion waits for the last letters; reduced motion has a
            // much shorter intro, so it shows the number with the name.
            rolling={
              reducedMotion
                ? started
                : stage === "GREETING" || stage === "COMPLETE"
            }
            reducedMotion={reducedMotion}
          />
        </svg>

        <div className="mt-1 grid w-full grid-cols-[minmax(0,1fr)_minmax(5rem,0.7fr)_auto] items-center gap-3 px-1 font-mono text-[9px] tracking-wide text-observatory-amber/75 sm:mt-0 sm:grid-cols-[minmax(0,1fr)_minmax(8rem,1fr)_auto] sm:gap-5 sm:text-[11px]">
          <p className="min-w-0 truncate" aria-live="off">
            {stage === "INITIALIZING" && "Preparing environment..."}
            {stage === "MORPHING" && "Establishing identity..."}
            {stage === "TRACING" && "Tracing signature..."}
            {stage === "GREETING" && "Calibrating language interface..."}
            {stage === "COMPLETE" && "Observatory initialized."}
          </p>
          <div
            className="h-[2px] overflow-hidden rounded-full bg-observatory-amber/15"
            role="progressbar"
            aria-label="Observatory initialization progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <motion.div
              className="h-full origin-left rounded-full bg-observatory-amber"
              initial={false}
              animate={{ width: String(progress) + "%" }}
              transition={{
                duration: reducedMotion ? 0.01 : 0.08,
                ease: "easeOut",
              }}
            />
          </div>
          <p className="min-w-[3.5rem] text-right tabular-nums">
            {Math.round(progress)}%
          </p>
        </div>

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          initial={false}
          animate={{
            opacity: started ? 0.3 : 0,
            scale: started ? 1 : 0.94,
          }}
          transition={{ duration: reducedMotion ? 0.01 : 0.6, ease: "easeOut" }}
          style={{
            background:
              "radial-gradient(ellipse at 50% 54%, rgba(201,146,74,.16) 0%, rgba(201,146,74,.06) 36%, rgba(201,146,74,0) 70%)",
            filter: "blur(18px)",
          }}
        />
      </div>
    </div>
  );
}

function GreetingMarquee({ reducedMotion }: { reducedMotion: boolean }) {
  const clipRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const greetingRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const frameRef = useRef<number | null>(null);
  const previousFrameTimeRef = useRef<number | null>(null);
  const offsetRef = useRef(0);
  const hasInitialOffsetRef = useRef(false);
  const cycleWidthRef = useRef(0);
  const clipWidthRef = useRef(0);
  const widthsRef = useRef<number[]>([]);
  const activeIndexRef = useRef(0);
  const reducedMotionRef = useRef(reducedMotion);
  const [activeIndex, setActiveIndex] = useState(0);

  const applyFrame = useCallback((offset: number) => {
    const track = trackRef.current;
    const cycleWidth = cycleWidthRef.current;
    if (!track || cycleWidth <= 0) return;

    const widths = widthsRef.current;
    track.style.transform = `translate3d(-${offset}px, 0, 0)`;

    const focusItems = getGreetingFocus(
      offset,
      clipWidthRef.current,
      widths,
      Math.ceil(greetingRefs.current.length / Math.max(widths.length, 1)),
    );
    let nextActiveIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const focusItem of focusItems) {
      const element = greetingRefs.current[focusItem.index];
      if (!element) continue;

      const sourceIndex = focusItem.index % GREETINGS.length;
      element.style.opacity = String(focusItem.opacity);
      element.style.transform = `scale(${focusItem.scale})`;
      element.style.fontWeight = focusItem.focused ? "600" : "400";
      element.style.color = focusItem.focused
        ? "var(--observatory-amber)"
        : "var(--observatory-muted)";
      element.style.textShadow = focusItem.focused
        ? "0 0 16px rgba(201,146,74,.22)"
        : "none";

      if (focusItem.distance < nearestDistance) {
        nearestDistance = focusItem.distance;
        nextActiveIndex = sourceIndex;
      }
    }

    if (activeIndexRef.current !== nextActiveIndex) {
      activeIndexRef.current = nextActiveIndex;
      setActiveIndex(nextActiveIndex);
    }
  }, []);

  const measure = useCallback(() => {
    const clip = clipRef.current;
    const ruler = rulerRef.current;
    if (!clip || !ruler) return;

    const nextWidths = Array.from(
      ruler.children,
      (child) => (child as HTMLElement).getBoundingClientRect().width,
    );
    const nextCycleWidth = nextWidths.reduce((sum, width) => sum + width, 0);
    const oldCycleWidth = cycleWidthRef.current;

    if (
      oldCycleWidth > 0 &&
      nextCycleWidth > 0 &&
      oldCycleWidth !== nextCycleWidth
    ) {
      offsetRef.current = (offsetRef.current / oldCycleWidth) * nextCycleWidth;
    }

    widthsRef.current = nextWidths;
    cycleWidthRef.current = nextCycleWidth;
    // The track is positioned from the clip's left edge, so the focus point must
    // be measured against the clip, not the padded wrapper around it.
    clipWidthRef.current = clip.getBoundingClientRect().width;

    if (
      !hasInitialOffsetRef.current &&
      nextCycleWidth > 0 &&
      nextWidths[0] > 0
    ) {
      const centeredHelloOffset = nextWidths[0] / 2 - clipWidthRef.current / 2;
      offsetRef.current =
        ((centeredHelloOffset % nextCycleWidth) + nextCycleWidth) %
        nextCycleWidth;
      hasInitialOffsetRef.current = true;
    }

    if (reducedMotionRef.current) applyFrame(offsetRef.current);
  }, [applyFrame]);

  useEffect(() => {
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    if (clipRef.current) observer?.observe(clipRef.current);
    if (rulerRef.current) observer?.observe(rulerRef.current);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => undefined);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    // Reduced motion shows the same five-greeting composition, held still.
    if (reducedMotion) applyFrame(offsetRef.current);
  }, [applyFrame, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || cycleWidthRef.current <= 0) return;
    let cancelled = false;

    applyFrame(offsetRef.current);

    const tick = (timestamp: number) => {
      if (cancelled) return;

      const previous = previousFrameTimeRef.current;
      previousFrameTimeRef.current = timestamp;
      if (previous !== null) {
        const cycleWidth = cycleWidthRef.current;
        if (cycleWidth > 0) {
          offsetRef.current =
            (offsetRef.current +
              ((timestamp - previous) / 1000) * GREETING_SPEED_PX_PER_SECOND) %
            cycleWidth;
          applyFrame(offsetRef.current);
        }
      }

      frameRef.current = window.requestAnimationFrame(tick);
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (frameRef.current !== null)
        window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      previousFrameTimeRef.current = null;
    };
  }, [applyFrame, reducedMotion]);

  const greetingTrack = [...GREETINGS, ...GREETINGS, ...GREETINGS];

  return (
    <div className="mx-auto w-full max-w-5xl shrink-0 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-12 [@media(max-height:500px)]:pb-2">
      <div
        ref={clipRef}
        className="relative overflow-hidden py-3 [container-type:inline-size]"
      >
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[min(36%,17rem)] -translate-x-1/2"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(11,13,16,.12) 20%, rgba(11,13,16,.18) 50%, rgba(11,13,16,.12) 80%, transparent)",
            maskImage:
              "linear-gradient(90deg, transparent, black 18%, black 82%, transparent)",
          }}
        />

        <div
          ref={trackRef}
          // The server cannot know the motion preference, so anything that
          // depends on it in this markup is left to CSS to avoid a mismatch.
          className="flex w-max items-center will-change-transform motion-reduce:will-change-auto"
          style={{ transform: "translate3d(0, 0, 0)" }}
          aria-hidden="true"
        >
          {greetingTrack.map((greeting, index) => (
            <span
              key={`${greeting}-${index}`}
              ref={(element) => {
                greetingRefs.current[index] = element;
              }}
              className={GREETING_SLOT_CLASS}
              style={{
                ...GREETING_SLOT_STYLE,
                opacity: 0.3,
                transform: "scale(0.72)",
                color: "var(--observatory-muted)",
                transition: "color 100ms linear, text-shadow 100ms linear",
              }}
            >
              {greeting}
            </span>
          ))}
        </div>

        <div
          ref={rulerRef}
          className="pointer-events-none absolute left-[-9999px] top-0 flex w-max opacity-0"
          aria-hidden="true"
        >
          {GREETINGS.map((greeting) => (
            <span
              key={greeting}
              className={GREETING_SLOT_CLASS}
              style={GREETING_SLOT_STYLE}
            >
              {greeting}
            </span>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="off">
        {GREETINGS[activeIndex]}
      </p>
    </div>
  );
}

export function ObservatoryBootSequence({
  onComplete,
}: ObservatoryBootSequenceProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);
  const [stage, setStage] = useState<ObservatoryBootStage>("INITIALIZING");
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const completionNotifiedRef = useRef(false);
  const completionCallbackRef = useRef(onComplete);

  useEffect(() => {
    completionCallbackRef.current = onComplete;
  }, [onComplete]);

  const completeOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStage("COMPLETE");
  }, []);

  useEffect(() => {
    if (stage === "COMPLETE") return;
    const stages = ["INITIALIZING", "MORPHING", "TRACING", "GREETING"] as const;
    const durationFor = (currentStage: (typeof stages)[number]) =>
      getObservatoryBootDuration(currentStage, reducedMotion);
    const totalDuration = stages.reduce(
      (total, currentStage) => total + durationFor(currentStage),
      0,
    );
    const stageStart = stages
      .slice(0, stages.indexOf(stage))
      .reduce((total, currentStage) => total + durationFor(currentStage), 0);
    const stageDuration = durationFor(stage);
    let frame = 0;
    const startedAt = performance.now();
    const updateProgress = (now: number) => {
      const elapsed = Math.min(now - startedAt, stageDuration);
      setProgress(
        Math.min(99.5, ((stageStart + elapsed) / totalDuration) * 100),
      );
      if (elapsed < stageDuration && !completedRef.current)
        frame = window.requestAnimationFrame(updateProgress);
    };
    frame = window.requestAnimationFrame(updateProgress);
    return () => window.cancelAnimationFrame(frame);
  }, [reducedMotion, stage]);

  useEffect(() => {
    if (stage === "COMPLETE") {
      completedRef.current = true;
      if (!completionNotifiedRef.current) {
        completionNotifiedRef.current = true;
        completionCallbackRef.current();
      }
      return;
    }

    if (completedRef.current) return;
    const nextStage = getNextObservatoryBootStage(stage);
    const duration = getObservatoryBootDuration(stage, reducedMotion);
    return scheduleObservatoryBootTransition(() => {
      if (!completedRef.current) setStage(nextStage);
    }, duration);
  }, [reducedMotion, stage]);

  useEffect(() => {
    const skipOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") completeOnce();
    };
    window.addEventListener("keydown", skipOnEscape);
    return () => window.removeEventListener("keydown", skipOnEscape);
  }, [completeOnce]);

  return (
    <section
      aria-label="Observatory initialization"
      className="observatory-boot relative flex flex-col overflow-hidden"
    >
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 pt-14 [@media(max-height:500px)]:pt-2">
        <IdentityAnimation
          stage={stage}
          reducedMotion={reducedMotion}
          progress={progress}
        />
      </div>
      <GreetingMarquee reducedMotion={reducedMotion} />
      {stage !== "COMPLETE" ? (
        <button
          type="button"
          onClick={completeOnce}
          aria-label="Skip startup animation"
          className="absolute right-4 top-3 z-20 min-h-10 rounded-full border border-observatory-amber/40 px-4 py-2 font-mono text-xs text-observatory-ink transition-colors hover:border-observatory-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-observatory-amber focus-visible:ring-offset-2 focus-visible:ring-offset-observatory-surface"
        >
          Skip intro
        </button>
      ) : null}
      <p className="sr-only" role="status" aria-live="polite">
        {stage === "COMPLETE"
          ? "Observatory ready."
          : "Observatory initialization in progress."}
      </p>
    </section>
  );
}
