"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { JourneyStory } from "@/features/journey/journey-story";
import { PROFILE_ACCENT, type ProfileAccent } from "@/features/profile/accent";
import { PROFILE_PORTRAIT, type Portrait } from "@/features/profile/portrait";
import {
  FocusPanel,
  ProvenanceTag,
  SectionBody,
  sectionTitle,
} from "@/features/profile/sections";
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
  return (
    <div
      data-avatar={portrait ? "portrait" : "monogram"}
      className={`relative flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full border-2 sm:h-24 sm:w-24 ${accent.border} bg-black/40 shadow-[0_0_32px_-6px_currentColor] ${accent.text}`}
    >
      {portrait ? (
        <div
          role="img"
          aria-label={portrait.alt}
          className="h-full w-full rounded-full bg-cover bg-center"
          style={{ backgroundImage: `url("${portrait.src}")` }}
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
export function ProfileApp({ intent, mode }: AppProps) {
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

  useEffect(() => {
    if (showStory) {
      article.current?.querySelector<HTMLElement>("[data-story]")?.focus();
    } else if (wasShowing.current) {
      opener.current?.focus();
    }
    wasShowing.current = showStory;
  }, [showStory]);

  const leave = () => setImmersive(false);

  if (showStory) {
    return (
      <article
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
        <JourneyStory tone="amber" height="min(60dvh, 520px)" />
      </article>
    );
  }

  const jump = (id: string) => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`profile-${id}`)?.scrollIntoView?.({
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
      ref={article}
      data-app="profile"
      data-mode={view.mode}
      data-lens={view.lens}
      aria-label="Profile"
      className="max-h-[min(70vh,640px)] space-y-4 overflow-y-auto pr-1 [scroll-padding-top:3.5rem]"
    >
      <header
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
                onClick={() => setImmersive(true)}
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
        <nav
          aria-label="Profile sections"
          className="sticky top-0 z-10 -mx-1 flex gap-2 overflow-x-auto bg-observatory-panel/80 px-1 py-2 backdrop-blur"
        >
          {index.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-jump={entry.id}
              onClick={() => jump(entry.id)}
              className={`shrink-0 rounded-full border border-white/10 px-3 py-1 font-mono text-[11px] text-observatory-muted transition duration-observatory hover:bg-white/10 hover:text-observatory-ink motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
            >
              {entry.title}
            </button>
          ))}
        </nav>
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
    </article>
  );
}
