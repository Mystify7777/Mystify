import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (never built by concatenation) so Tailwind can see them. */
export const TRASH_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string; outline: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    outline: "focus-visible:outline-observatory-amber",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    outline: "focus-visible:outline-observatory-violet",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    outline: "focus-visible:outline-observatory-cyan",
  },
};
