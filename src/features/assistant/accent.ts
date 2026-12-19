import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (not interpolated) so Tailwind can see them. */
export const ASSISTANT_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string; hover: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    hover: "hover:bg-observatory-amber/10",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    hover: "hover:bg-observatory-violet/10",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    hover: "hover:bg-observatory-cyan/10",
  },
};
