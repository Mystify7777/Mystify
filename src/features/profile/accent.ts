import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (not interpolated) so Tailwind can see them. */
export const PROFILE_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string; focus: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    focus: "focus-visible:outline-observatory-amber",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    focus: "focus-visible:outline-observatory-violet",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    focus: "focus-visible:outline-observatory-cyan",
  },
};
