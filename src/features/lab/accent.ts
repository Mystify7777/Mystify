import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (not interpolated) so Tailwind can see them. */
export const LAB_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string; selected: string; outline: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    selected: "border-observatory-amber/60 bg-observatory-amber/10",
    outline: "focus-visible:outline-observatory-amber",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    selected: "border-observatory-violet/60 bg-observatory-violet/10",
    outline: "focus-visible:outline-observatory-violet",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    selected: "border-observatory-cyan/60 bg-observatory-cyan/10",
    outline: "focus-visible:outline-observatory-cyan",
  },
};
