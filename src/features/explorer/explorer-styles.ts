import { MODE_ACCENT } from "@/features/projects/accent";

export const ACCENT = MODE_ACCENT.explorer;

/** Shared focus ring: full class names so Tailwind can see them. */
export const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-violet";

export const TRANSITION =
  "transition duration-observatory ease-observatory motion-reduce:transition-none";

export const CHIP_BASE = `inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] ${TRANSITION} ${FOCUS} disabled:cursor-not-allowed disabled:opacity-40`;
export const CHIP_OFF =
  "border-white/10 text-observatory-muted hover:bg-white/5 hover:text-observatory-ink";
export const CHIP_ON =
  "border-observatory-violet/60 bg-observatory-violet/15 text-observatory-ink";
