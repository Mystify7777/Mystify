"use client";

import React from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

const CARD = "rounded-2xl border border-white/10 p-4";
const BUTTON =
  "mt-3 min-h-10 rounded-lg border border-white/15 px-4 text-sm text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-violet";

/**
 * Where the Profile points at the Journey. The Journey itself is an Explorer
 * app, so Recruiter is told it exists and offered a quick switch; Explorer is
 * given a way to open it. Engineer does not show this section.
 */
export function JourneyLink({ mode }: { mode: ObservatoryMode }) {
  const setMode = useObservatoryStore((state) => state.setMode);
  const openJourney = useObservatoryStore((state) =>
    state.commands.find((command) => command.id === "journey.open"),
  );

  if (mode === "recruiter") {
    return (
      <section data-section="journey" aria-label="Journey" className={CARD}>
        <p className="text-sm leading-6 text-observatory-ink">
          There is an immersive version of this in{" "}
          {MODE_GATEWAY_CONTENT.explorer.title} mode: how the scope of the work
          widened, told as a scroll story.
        </p>
        <button
          type="button"
          className={BUTTON}
          onClick={() => setMode("explorer")}
        >
          Switch to {MODE_GATEWAY_CONTENT.explorer.title}
        </button>
      </section>
    );
  }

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
