import type { ObservatoryMode } from "@/state/use-observatory-store";

/** Full class names (not interpolated) so Tailwind can see them. */
export const MODE_ACCENT: Record<
  ObservatoryMode,
  { text: string; border: string; fill: string; stroke: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    fill: "fill-observatory-amber",
    stroke: "stroke-observatory-amber",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    fill: "fill-observatory-violet",
    stroke: "stroke-observatory-violet",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    fill: "fill-observatory-cyan",
    stroke: "stroke-observatory-cyan",
  },
};
