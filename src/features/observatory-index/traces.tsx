"use client";

import React, { useState } from "react";
import { dockExtensionIds } from "@/components/shell/dock-layout";
import { appRegistry } from "@/components/shell/apps/app-registry";
import {
  CHIP_BASE,
  CHIP_OFF,
  CHIP_ON,
} from "@/features/explorer/explorer-styles";
import { openProjectInShell } from "@/features/projects/open-in-shell";
import {
  clearDiscovery,
  DISCOVERIES,
  openDiscovery,
  useDiscovery,
} from "@/features/observatory-index/discovery";
import { useObservatoryStore } from "@/state/use-observatory-store";

export function openPath(discovery: (typeof DISCOVERIES)[number]) {
  openDiscovery(discovery.id);
  openProjectInShell(discovery.opens);
}

export function RecentTraces() {
  const { opened, catalogued } = useDiscovery();
  const [confirming, setConfirming] = useState(false);
  const traces = DISCOVERIES.filter((d) => opened.includes(d.id));
  const empty = opened.length === 0 && catalogued.length === 0;

  return (
    <section aria-label="Recent traces" className="space-y-2">
      <h2 className="text-sm font-semibold">Recent traces</h2>
      {traces.length === 0 ? (
        <p className="text-xs text-observatory-muted">
          No discovery opened yet. Select an AquaVeda node to find one.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {traces.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                className={`${CHIP_BASE} ${CHIP_OFF}`}
                onClick={() => openPath(d)}
              >
                {d.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-xs text-observatory-muted">
        {empty ? "No history saved." : "Saved in this browser only."}
      </p>
      {empty ? null : (
        <button
          type="button"
          className={`${CHIP_BASE} ${confirming ? CHIP_ON : CHIP_OFF}`}
          onClick={() => {
            if (confirming) clearDiscovery();
            setConfirming(!confirming);
          }}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? "Confirm: clear history" : "Clear history"}
        </button>
      )}
    </section>
  );
}

/** Apps the dock has no room for in Explorer. */
export function Extensions() {
  const commands = useObservatoryStore((state) => state.commands);
  const ids = dockExtensionIds([
    "projects",
    "engine-room",
    ...appRegistry.forMode("explorer").map((app) => app.id),
  ]);

  return (
    <section aria-label="Extensions" className="space-y-2">
      <h2 className="text-sm font-semibold">Extensions</h2>
      <ul className="flex flex-wrap gap-2">
        {ids.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={`${CHIP_BASE} ${CHIP_OFF}`}
              onClick={() =>
                commands.find((c) => c.id === `${id}.open`)?.execute()
              }
            >
              {appRegistry.get(id)?.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
