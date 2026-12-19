import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Full class names (not interpolated) so Tailwind can see them. */
export interface ProfileAccent {
  text: string;
  border: string;
  focus: string;
  /** A thin vertical rail on a section's left edge. */
  bar: string;
  /** A tinted fill for badges and chips. */
  chip: string;
  /** The solid dot used as a list or timeline marker. */
  dot: string;
  /** The hero's wash of colour. */
  wash: string;
  /** The hero's texture: stars, grid, or nothing. Decoration only. */
  texture: string;
  /** Gradient text for the name. */
  gradient: string;
  /** The same colours for a `::before` marker or number. */
  beforeText: string;
  beforeDot: string;
}

export const PROFILE_ACCENT: Record<ObservatoryMode, ProfileAccent> = {
  recruiter: {
    text: "text-observatory-amber",
    border: "border-observatory-amber/40",
    focus: "focus-visible:outline-observatory-amber",
    bar: "bg-observatory-amber/60",
    chip: "border-observatory-amber/30 bg-observatory-amber/10 text-observatory-amber",
    dot: "bg-observatory-amber",
    beforeText: "before:text-observatory-amber",
    beforeDot: "before:bg-observatory-amber",
    wash: "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(201,146,74,0.20),transparent_60%),radial-gradient(80%_80%_at_0%_100%,rgba(201,146,74,0.07),transparent_70%)]",
    texture: "",
    gradient: "from-[#f3e2c4] via-observatory-ink to-observatory-ink",
  },
  explorer: {
    text: "text-observatory-violet",
    border: "border-observatory-violet/40",
    focus: "focus-visible:outline-observatory-violet",
    bar: "bg-observatory-violet/60",
    chip: "border-observatory-violet/30 bg-observatory-violet/10 text-observatory-violet",
    dot: "bg-observatory-violet",
    beforeText: "before:text-observatory-violet",
    beforeDot: "before:bg-observatory-violet",
    wash: "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(155,127,212,0.22),transparent_60%),radial-gradient(80%_80%_at_0%_100%,rgba(155,127,212,0.08),transparent_70%)]",
    texture:
      "bg-[radial-gradient(rgba(155,127,212,0.45)_1px,transparent_1.4px)] [background-size:24px_24px] [mask-image:linear-gradient(120deg,transparent_10%,black_70%)]",
    gradient: "from-[#e4d9fb] via-observatory-ink to-observatory-ink",
  },
  engineer: {
    text: "text-observatory-cyan",
    border: "border-observatory-cyan/40",
    focus: "focus-visible:outline-observatory-cyan",
    bar: "bg-observatory-cyan/60",
    chip: "border-observatory-cyan/30 bg-observatory-cyan/10 text-observatory-cyan",
    dot: "bg-observatory-cyan",
    beforeText: "before:text-observatory-cyan",
    beforeDot: "before:bg-observatory-cyan",
    wash: "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(0,212,255,0.16),transparent_60%),radial-gradient(80%_80%_at_0%_100%,rgba(0,212,255,0.06),transparent_70%)]",
    texture:
      "bg-[linear-gradient(rgba(0,212,255,0.14)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.14)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(120deg,transparent_10%,black_70%)]",
    gradient: "from-[#c8f3ff] via-observatory-ink to-observatory-ink",
  },
};
