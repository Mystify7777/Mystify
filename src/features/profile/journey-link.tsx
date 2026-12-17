"use client";

import React from "react";
import { useObservatoryStore } from "@/state/use-observatory-store";

const CARD = "rounded-2xl border border-white/10 p-4";
const BUTTON =
  "mt-3 min-h-10 rounded-lg border border-white/15 px-4 text-sm text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-violet";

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
      </button>
    </section>
  );
}
