"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "@/components/motion/motion.css";
import { TEMPO } from "@/components/motion/motion-presets";
import {
  ParallaxMotif,
  ProgressRail,
} from "@/components/motion/profile-effects";
import { boxWithin, unfold, type Box } from "@/components/motion/unfold";
import { motionAllowed } from "@/components/motion/use-motion-allowed";
import type { AppProps } from "@/components/shell/apps/contract";
import { JourneyStory } from "@/features/journey/journey-story";
import { PROFILE_ACCENT, type ProfileAccent } from "@/features/profile/accent";
import { SectionIndex } from "@/features/profile/section-index";
import { PROFILE_PORTRAIT, type Portrait } from "@/features/profile/portrait";
import {
  FocusPanel,
  ProvenanceTag,
  SectionBody,
  sectionTitle,
} from "@/features/profile/sections";
import { NextSteps } from "@/features/profile/next-steps";
import { buildProfileView } from "@/features/profile/view-model";

/** "Aryan Kumar" → "AK". Decoration only; never shown as a fact. */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

/**
 * The header portrait: the owner's photo when one is configured in
 * portrait.ts, otherwise their initials. Either way it is decoration, so the
 * name beside it is what assistive technology reads.
 */
export function ProfileAvatar({
  name,
  accent,
  portrait = PROFILE_PORTRAIT,
}: {
  name: string;
  accent: ProfileAccent;
  portrait?: Portrait | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const photo = portrait && portrait.src !== failedSrc ? portrait : null;

  return (
    <div
      data-avatar={photo ? "portrait" : "monogram"}
      className={`relative flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full border-2 sm:h-24 sm:w-24 ${accent.border} bg-black/40 shadow-[0_0_32px_-6px_currentColor] ${accent.text}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.src}
          alt={photo.alt}
          onError={() => setFailedSrc(photo.src)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="select-none font-mono text-xl tracking-[0.12em] sm:text-2xl"
        >
          {initialsOf(name)}
        </span>
      )}
    </div>
  );
}

/**
 * The Profile App. One implementation for every mode: the mode arrives as a
 * prop and only chooses the lens (see PROFILE_DEPTH). All content is built by
 * buildProfileView; this component only renders it.
 */
export function ProfileApp({ intent, mode, leaveFor }: AppProps) {
  const view = useMemo(
    () => buildProfileView({ mode, intent }),
    [mode, intent],
  );
  const accent = PROFILE_ACCENT[view.mode];

  // Recruiter may read the Journey as a story, here in this window: no mode
  // change and no other window. The page stays the quick scannable one until
  // the visitor asks.
  const canImmerse = view.mode === "recruiter";
  const [immersive, setImmersive] = useState(false);
  const showStory = immersive && canImmerse;

  // A new mode starts on that mode's own page, never inside the story.
  useEffect(() => setImmersive(false), [view.mode]);
  const article = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const wasShowing = useRef(false);

  // Immersive grows out of the header and folds back into it.
  const header = useRef<HTMLElement>(null);
  const headerBox = useRef<Box | null>(null);
  const closing = useRef(false);
  const enter = () => {
    const element = header.current;
    const host = element?.closest("article")?.parentElement;
    headerBox.current = element && host ? boxWithin(element, host) : null;
    setImmersive(true);
  };
  useLayoutEffect(() => {
    const element = article.current;
    const host = element?.parentElement;
    if (!showStory || !element || !host || !headerBox.current) return;
    if (motionAllowed())
      void unfold(element, host, headerBox.current, "open", TEMPO.recruiter);
  }, [showStory]);

  useEffect(() => {
    if (showStory) {
      article.current?.querySelector<HTMLElement>("[data-story]")?.focus();
    } else if (wasShowing.current) {
      opener.current?.focus();
    }
    wasShowing.current = showStory;
  }, [showStory]);

  const leave = () => {
    const element = article.current;
    const host = element?.parentElement;
    if (!element || !host || !headerBox.current || !motionAllowed()) {
      setImmersive(false);
      return;
    }
    if (closing.current) return;
    closing.current = true;
    void unfold(
      element,
      host,
      headerBox.current,
      "close",
      TEMPO.recruiter,
    ).then(() => {
      closing.current = false;
      setImmersive(false);
    });
  };

  if (showStory) {
    return (
      <article
        key="story"
        ref={article}
        data-app="profile"
        data-mode={view.mode}
        data-immersive=""
        aria-label="Profile"
        className="space-y-3"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          leave();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <p
            className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
          >
            {view.label} · Immersive
          </p>
          <button
            type="button"
            className={`min-h-9 rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
            onClick={leave}
          >
            Back to profile
          </button>
        </div>
        <JourneyStory
          staged
          tone="amber"
          height="min(60dvh, 520px)"
          ending={
            leaveFor ? (
              <NextSteps accent={accent} leaveFor={leaveFor} />
            ) : undefined
          }
        />
      </article>
    );
  }

  const jump = (id: string) => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heading = document.getElementById(`profile-${id}`);
    // Jumping to a folded branch opens it.
    heading
      ?.querySelector<HTMLButtonElement>('button[aria-expanded="false"]')
      ?.click();
    heading?.scrollIntoView?.({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  };
  const index = view.sections.flatMap((section) => {
    const title = sectionTitle(section.id, view.mode);
    return title ? [{ id: section.id, title }] : [];
  });

  return (
    <article
      key={`page-${view.mode}`}
      ref={article}
      data-app="profile"
      data-mode={view.mode}
      data-lens={view.lens}
      aria-label="Profile"
      className="relative isolate min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 [scroll-padding-top:3.5rem]"
    >
      {view.mode === "recruiter" ? (
        <ProgressRail className={accent.dot} />
      ) : null}
      {view.mode === "explorer" ? <ParallaxMotif /> : null}
      <header
        ref={header}
        data-hero={view.mode}
        className={`relative overflow-hidden rounded-3xl border px-5 py-6 sm:px-7 sm:py-8 ${accent.border} ${accent.wash}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${accent.texture}`}
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <p
              className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
            >
              {view.label}
            </p>
            {canImmerse ? (
              <button
                ref={opener}
                type="button"
                title="Read how the scope of the work widened, as a scroll story"
                className={`min-h-9 rounded-lg border bg-black/20 px-3 py-1.5 font-mono text-xs hover:bg-white/10 focus-visible:outline focus-visible:outline-2 ${accent.border} ${accent.text} ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
                onClick={enter}
              >
                Immersive
              </button>
            ) : null}
          </div>
          <div className="mt-5 flex items-center gap-4 sm:gap-6">
            <ProfileAvatar name={view.identity.name} accent={accent} />
            <div className="min-w-0">
              <h2
                className={`bg-gradient-to-r bg-clip-text text-3xl font-medium tracking-tight text-transparent sm:text-4xl ${accent.gradient}`}
              >
                {view.identity.name}
              </h2>
              <p className="mt-2 text-sm leading-6 text-observatory-muted">
                {view.identity.degree} · {view.identity.institution} ·
                graduating {view.identity.graduating}
              </p>
              <ProvenanceTag provenance={view.identity.provenance} />
            </div>
          </div>
        </div>
      </header>

      {index.length >= 3 ? (
        <SectionIndex entries={index} accent={accent} onJump={jump} />
      ) : null}

      {view.notice ? (
        <p
          role="status"
          data-notice={view.notice.kind}
          className="rounded-2xl border border-observatory-amber/30 bg-observatory-amber/5 p-4 text-xs leading-5 text-observatory-amber"
        >
          {view.notice.message}
        </p>
      ) : null}

      {view.focus ? <FocusPanel focus={view.focus} mode={view.mode} /> : null}

      {view.sections.map((section, position) => (
        <SectionBody
          key={section.id}
          section={section}
          mode={view.mode}
          index={position + 1}
        />
      ))}

      {leaveFor ? <NextSteps accent={accent} leaveFor={leaveFor} /> : null}
    </article>
  );
}
