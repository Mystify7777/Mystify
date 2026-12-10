import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (not interpolated) so Tailwind can see them. */
export const CERTIFICATIONS_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
  },
};
