"use client";

import React, { useEffect, useRef, useState } from "react";
import type { MediaClip, MediaImage } from "@/features/projects/project-media";

const FRAME =
  "overflow-hidden rounded-xl border border-white/15 bg-black/40 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.8)]";

/** The three dots of a window, as decoration. */
function FrameBar() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.04] px-3 py-2"
    >
      <span className="h-2 w-2 rounded-full bg-white/20" />
      <span className="h-2 w-2 rounded-full bg-white/20" />
      <span className="h-2 w-2 rounded-full bg-white/20" />
    </div>
  );
}

/**
 * Shown where a screenshot has not been supplied yet, and said so plainly. It
 * names what the shot is meant to show, so the gap is a to-do, not a mystery.
 */
function Pending({
  label,
  hint,
  reason = "Screenshot pending",
}: {
  label: string;
  hint?: string;
  reason?: string;
}) {
  return (
    <div
      data-media="pending"
      className="grid aspect-[16/10] place-items-center bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.03)_0,rgba(255,255,255,0.03)_10px,transparent_10px,transparent_20px)] px-6 text-center"
    >
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted">
          {reason}
        </p>
        <p className="mt-2 text-sm text-observatory-ink">{label}</p>
        {hint ? (
          <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-observatory-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type SaveDataConnection = EventTarget & { saveData?: boolean };
const connection = () =>
  (navigator as Navigator & { connection?: SaveDataConnection }).connection;

/** Motion is fine unless the visitor or their connection asks for less. */
function readPlayable() {
  const reduced =
    document.documentElement.dataset.motion === "reduced" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  return !reduced && connection()?.saveData !== true;
}

/**
 * Whether to play motion at all, kept current: the Observatory's own toggle
 * (which sets `data-motion` on <html>), the system setting and a data saver can
 * each change while a clip is on screen. Decided after mount, so the first
 * paint, and any server render, is the still poster.
 */
function usePlayableMotion() {
  const [playable, setPlayable] = useState(false);
  useEffect(() => {
    const update = () => setPlayable(readPlayable());
    update();

    const observer =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(update);
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-motion"],
    });
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    query?.addEventListener?.("change", update);
    const link = connection();
    link?.addEventListener?.("change", update);

    return () => {
      observer?.disconnect();
      query?.removeEventListener?.("change", update);
      link?.removeEventListener?.("change", update);
    };
  }, []);
  return playable;
}

/** A short looping clip: plays only while on screen, otherwise its poster. */
function Clip({ clip, label }: { clip: MediaClip; label: string }) {
  const playable = usePlayableMotion();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!playable || !element || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void element.play().catch(() => undefined);
      else element.pause();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [playable]);

  if (!playable) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={clip.poster.src}
        alt={clip.poster.alt}
        width={clip.poster.width}
        height={clip.poster.height}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full"
      />
    );
  }
  return (
    <video
      ref={video}
      muted
      loop
      playsInline
      preload="none"
      poster={clip.poster.src}
      aria-label={label}
      width={clip.poster.width}
      height={clip.poster.height}
      className="block h-auto w-full"
    >
      {clip.sources.map((source) => (
        <source key={source.src} src={source.src} type={source.type} />
      ))}
    </video>
  );
}

/**
 * One piece of product evidence in a window frame: the clip if there is one,
 * else the screenshot, else a labelled placeholder. A screenshot that fails to
 * load falls back to the placeholder too.
 */
export function MediaFrame({
  media,
  clip,
  label,
  hint,
  showFullSize = false,
  sizes = "auto, (min-width: 640px) 50vw, 100vw",
}: {
  media: MediaImage | null;
  clip?: MediaClip | null;
  /** What this frame is, for the placeholder and the clip's name. */
  label: string;
  /** What the missing shot should show. */
  hint?: string;
  showFullSize?: boolean;
  sizes?: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string>();
  const failed = !!media && failedSrc === media.src;
  const shown = media && !failed ? media : null;
  const caption = (clip ? clip.poster.caption : undefined) ?? shown?.caption;

  return (
    <figure className="m-0">
      <div className={FRAME}>
        <FrameBar />
        {shown && showFullSize && !clip && (
          <button
            type="button"
            aria-pressed={zoomed}
            className="min-h-11 px-3 text-sm text-observatory-ink underline underline-offset-4"
            onClick={() => setZoomed((value) => !value)}
          >
            {zoomed ? "Fit to width" : "Zoom in"}
          </button>
        )}
        {clip ? (
          <Clip clip={clip} label={label} />
        ) : shown ? (
          <div
            className="overflow-x-auto"
            tabIndex={zoomed ? 0 : undefined}
            role={zoomed ? "region" : undefined}
            aria-label={zoomed ? "Enlarged screenshot" : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shown.src}
              srcSet={
                shown.preview && !zoomed
                  ? `${shown.preview} 640w, ${shown.src} ${shown.width}w`
                  : undefined
              }
              sizes={shown.preview && !zoomed ? sizes : undefined}
              alt={shown.alt}
              width={shown.width}
              height={shown.height}
              loading="lazy"
              decoding="async"
              onError={() => setFailedSrc(shown.src)}
              className={
                zoomed
                  ? "block h-auto w-[200%] max-w-none"
                  : "block h-auto w-full"
              }
            />
          </div>
        ) : (
          <Pending
            label={label}
            hint={hint}
            reason={failed ? "Screenshot unavailable" : "Screenshot pending"}
          />
        )}
      </div>
      {caption || (showFullSize && shown) ? (
        <figcaption className="mt-2 flex items-center gap-3 text-xs leading-5 text-observatory-muted">
          {caption}
          {showFullSize && shown && (
            <a
              className="ml-auto inline-flex min-h-11 shrink-0 items-center text-observatory-ink underline underline-offset-4"
              href={shown.src}
              target="_blank"
              rel="noopener noreferrer"
            >
              Full size<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </figcaption>
      ) : null}
    </figure>
  );
}
