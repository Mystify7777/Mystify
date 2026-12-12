"use client";

import React from "react";
import { ICON_FOR } from "@/components/shell/dock";
import { Icon } from "@/components/shell/icons";

export interface DesktopLauncher {
  id: string;
  title: string;
  description?: string;
  onOpen: () => void;
}

/**
 * Engineer's starting surface: a quiet desktop. It lists only apps that are
 * registered for this mode, and shows nothing about the system's state.
 */
export function EngineerDesktop({
  launchers,
}: {
  launchers: readonly DesktopLauncher[];
}) {
  return (
    <section aria-label="Engineer desktop" className="space-y-4 py-4">
      <p className="font-mono text-xs text-observatory-muted">
        Nothing is open. Choose something to inspect.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
        {launchers.map((launcher, index) => (
          <li key={launcher.id}>
            <button
              type="button"
              className={`flex h-full w-full flex-col items-start gap-2 rounded-xl border p-3 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan ${
                index === 0
                  ? "border-observatory-cyan/40 text-observatory-cyan"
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
