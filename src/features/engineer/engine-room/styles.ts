export const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan";

export const choice = (active: boolean) =>
  `rounded-md border px-3 py-2 text-left text-sm ${focus} ${
    active
      ? "border-observatory-cyan bg-observatory-cyan/10 text-observatory-ink"
      : "border-white/10 text-observatory-muted hover:text-observatory-ink"
  }`;
