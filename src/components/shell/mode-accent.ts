import type { ObservatoryMode } from "@/lib/observatory-mode";

// Same accent per mode as the gateway cards.
export const MODE_TEXT: Record<ObservatoryMode, string> = {
  recruiter: "text-observatory-amber",
  explorer: "text-observatory-violet",
  engineer: "text-observatory-cyan",
};

export const MODE_PILL_BORDER: Record<ObservatoryMode, string> = {
  recruiter: "border-observatory-amber/40 hover:border-observatory-amber",
  explorer: "border-observatory-violet/40 hover:border-observatory-violet",
  engineer: "border-observatory-cyan/40 hover:border-observatory-cyan",
};
