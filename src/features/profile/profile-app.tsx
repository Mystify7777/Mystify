"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { JourneyStory } from "@/features/journey/journey-story";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import {
  FocusPanel,
  ProvenanceTag,
  SectionBody,
} from "@/features/profile/sections";
import { buildProfileView } from "@/features/profile/view-model";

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

  return (
    <article
      ref={article}
      data-app="profile"
      data-mode={view.mode}
      data-lens={view.lens}
      aria-label="Profile"
      className="max-h-[min(70vh,640px)] space-y-4 overflow-y-auto pr-1"
    >
      <header>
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
              className={`min-h-9 rounded-lg border px-3 py-1.5 font-mono text-xs hover:bg-white/5 focus-visible:outline focus-visible:outline-2 ${accent.border} ${accent.text} ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
              onClick={() => setImmersive(true)}
            >
              Immersive
            </button>
          ) : null}
        </div>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-observatory-ink">
          {view.identity.name}
        </h2>
        <p className="mt-1 text-sm leading-6 text-observatory-muted">
          {view.identity.degree} · {view.identity.institution} · graduating{" "}
          {view.identity.graduating}
        </p>
        <ProvenanceTag provenance={view.identity.provenance} />
      </header>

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

      {view.sections.map((section) => (
        <SectionBody key={section.id} section={section} mode={view.mode} />
      ))}
    </article>
  );
}
