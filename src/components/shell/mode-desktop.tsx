"use client";

import React from "react";
import { ICON_FOR } from "@/components/shell/dock";
import { Icon } from "@/components/shell/icons";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface DesktopLauncher {
  id: string;
  title: string;
  description?: string;
  onOpen: () => void;
}

const FIRST_CARD: Partial<Record<ObservatoryMode, string>> = {
  explorer: "border-observatory-violet/40 text-observatory-violet",
  engineer: "border-observatory-cyan/40 text-observatory-cyan",
};
const FOCUS: Partial<Record<ObservatoryMode, string>> = {
  explorer: "focus-visible:outline-observatory-violet",
  engineer: "focus-visible:outline-observatory-cyan",
};

/**
 * A mode's starting surface: a quiet desktop. It lists only what is actually
 * registered for the mode and shows nothing about the system's state.
 */
export function ModeDesktop({
  label,
  hint,
  accent,
  launchers,
}: {
  label: string;
  hint: string;
  accent: ObservatoryMode;
  launchers: readonly DesktopLauncher[];
}) {
  return (
    <section aria-label={label} className="space-y-4 py-4">
      <p className="font-mono text-xs text-observatory-muted">{hint}</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
        {launchers.map((launcher, index) => (
          <li key={launcher.id}>
            <button
              type="button"
              className={`flex h-full w-full flex-col items-start gap-2 rounded-xl border p-3 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-2 ${FOCUS[accent] ?? ""} ${
                index === 0
                  ? (FIRST_CARD[accent] ?? "border-white/20")
                  : "border-white/10 text-observatory-ink"
              }`}
              onClick={launcher.onOpen}
            >
              <Icon name={ICON_FOR[launcher.id] ?? "window"} />
              <span className="font-mono text-sm">{launcher.title}</span>
              {launcher.description ? (
                <span className="line-clamp-3 text-xs text-observatory-muted">
                  {launcher.description}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
