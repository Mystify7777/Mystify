"use client";

import React from "react";
import { useObservatoryStore } from "@/state/use-observatory-store";

const CARD =
  "profile-rise relative overflow-hidden rounded-2xl border border-observatory-violet/30 bg-[radial-gradient(120%_120%_at_0%_0%,rgba(155,127,212,0.16),transparent_60%)] p-4 sm:p-5";
const BUTTON =
  "group mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-observatory-violet/40 bg-observatory-violet/10 px-4 text-sm text-observatory-violet transition duration-observatory hover:bg-observatory-violet/20 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-violet [@media(pointer:coarse)]:min-h-11";

/**
 * Explorer's way into the Journey app. Recruiter reads the same story inside
 * the Profile window (see ProfileApp), and Engineer shows neither, so this is
 * only ever rendered for Explorer.
 */
export function JourneyLink() {
  const openJourney = useObservatoryStore((state) =>
    state.commands.find((command) => command.id === "journey.open"),
  );

  if (!openJourney) return null;
  return (
    <section data-section="journey" aria-label="Journey" className={CARD}>
      <p className="text-sm leading-6 text-observatory-ink">
        The progression below, told as a scroll story.
      </p>
      <button type="button" className={BUTTON} onClick={openJourney.execute}>
        Open the Journey
        <span
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        >
          →
        </span>
      </button>
    </section>
  );
}
