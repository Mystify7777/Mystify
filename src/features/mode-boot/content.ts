/**
 * What each mode's entrance says. These are captions for a timed transition,
 * not status reports: nothing here claims that anything is loading, scanning,
 * healthy or discovered, and there is no progress figure.
 */
export type BootMode = "recruiter" | "explorer" | "engineer";

export interface ModeBootContent {
  title: string;
  tagline: string;
  /** What a screen reader hears while the transition runs. */
  announcement: string;
  /** Full-motion length. The visitor can always skip. */
  durationMs: number;
  accent: { text: string; border: string; glow: string };
}

export const MODE_BOOT: Record<BootMode, ModeBootContent> = {
  recruiter: {
    title: "Recruiter",
    tagline: "See the work, evidence first.",
    announcement: "Opening the Recruiter workspace.",
    durationMs: 1200,
    accent: {
      text: "text-observatory-amber",
      border:
        "border-observatory-amber/40 hover:border-observatory-amber focus-visible:outline-observatory-amber",
      glow: "var(--observatory-amber)",
    },
  },
  explorer: {
    title: "Explorer",
    tagline: "Follow the connections between projects.",
    announcement: "Opening the Explorer desktop.",
    durationMs: 1400,
    accent: {
      text: "text-observatory-violet",
      border:
        "border-observatory-violet/40 hover:border-observatory-violet focus-visible:outline-observatory-violet",
      glow: "var(--observatory-violet)",
    },
  },
  engineer: {
    title: "Engineer",
    tagline: "Inspect how the work is built.",
    announcement: "Opening the Engineer desktop.",
    durationMs: 1200,
    accent: {
      text: "text-observatory-cyan",
      border:
        "border-observatory-cyan/40 hover:border-observatory-cyan focus-visible:outline-observatory-cyan",
      glow: "var(--observatory-cyan)",
    },
  },
};
