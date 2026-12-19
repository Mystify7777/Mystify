"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { CHAOS_COMPONENTS, useChaos } from "@/components/shell/chaos";
import type { CommandAction } from "@/components/shell/types";
import { MoveGrip, useMovablePanel } from "@/components/shell/movable-panel";
import { useShellCommands } from "@/components/shell/use-shell-commands";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * The chaos controls panel. It stays up while components go dark, and it is
 * not one of the switches, so it can always put things back.
 */
export function ChaosPanel() {
  const engineer = useObservatoryStore((state) => state.mode === "engineer");
  const { off, panelOpen, toggle, restoreAll, openPanel, closePanel } =
    useChaos();

  const commands = useMemo<readonly CommandAction[]>(
    () =>
      engineer
        ? [
            {
              id: "chaos.open",
              label: "Open Chaos Controls",
              description:
                "Switch Observatory components off and on. Real, not simulated.",
              keywords: ["chaos", "disable", "toggle", "components", "switch"],
              execute: openPanel,
            },
          ]
        : [],
    [engineer, openPanel],
  );
  useShellCommands(commands);

  // Take focus on opening; give it back to whatever opened the panel.
  const panelRef = useRef<HTMLDivElement>(null);
  const { style, grip } = useMovablePanel(
    "chaos",
    panelRef,
    engineer && panelOpen,
  );
  useEffect(() => {
    if (!panelOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>('[role="switch"]')?.focus();
    return () => opener?.focus?.({ preventScroll: true });
  }, [panelOpen]);

  if (!engineer || !panelOpen) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Chaos Controls"
      style={style}
      className="fixed right-3 top-10 z-[1100] max-h-[calc(100dvh-5rem)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-observatory-chaos/40 bg-observatory-panel p-4 font-mono text-xs shadow-2xl"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          closePanel();
        }
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm uppercase tracking-wider text-observatory-chaos">
            Chaos controls
          </h2>
          <p className="mt-1 text-observatory-muted">
            Live switches, not a simulation. An off component is really gone
            until you turn it on, leave Engineer or reload.
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <MoveGrip label="chaos" grip={grip} />
          <button
            type="button"
            aria-label="Close chaos controls"
            className="h-7 w-7 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 shrink-0 rounded hover:bg-white/10 focus-visible:outline focus-visible:outline-1"
            onClick={closePanel}
          >
            ×
          </button>
        </div>
      </div>

      <ul className="mt-3 space-y-1">
        {CHAOS_COMPONENTS.map((item) => {
          const on = !off.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                className="flex w-full items-start justify-between gap-3 rounded-lg border border-white/10 px-3 py-2 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-1"
                onClick={() => toggle(item.id)}
              >
                <span>
                  <span className="block text-observatory-ink">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-observatory-muted">
                    {item.detail}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[10px] ${
                    on
                      ? "border-observatory-cyan/40 text-observatory-cyan"
                      : "border-observatory-chaos/60 text-observatory-chaos"
                  }`}
                >
                  {on ? "ON" : "OFF"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p role="status" className="text-observatory-muted">
          {off.length === 0
            ? "Everything is on."
            : `${off.length} of ${CHAOS_COMPONENTS.length} off.`}
        </p>
        <button
          type="button"
          disabled={off.length === 0}
          className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 focus-visible:outline focus-visible:outline-1 disabled:opacity-40"
          onClick={restoreAll}
        >
          Restore all
        </button>
      </div>
    </div>
  );
}
