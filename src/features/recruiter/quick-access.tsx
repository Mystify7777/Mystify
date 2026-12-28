"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CompactRecruiter } from "./compact-recruiter";
import { useShellCommands } from "@/components/shell/use-shell-commands";
import { useIsDesktop } from "@/components/shell/window-manager";
import {
  RecruiterDashboard,
  type RecruiterDashboardProps,
} from "@/features/recruiter/recruiter-dashboard";
import { useObservatoryStore } from "@/state/use-observatory-store";

export const QUICK_ACCESS_STORAGE_KEY = "observatory.quickAccess";
const STORAGE_KEY = QUICK_ACCESS_STORAGE_KEY;
/** The only visitor preference kept here: the panel was dismissed. */
export interface QuickAccessPreference {
  dismissed: boolean;
}

const FIRST_VISIT: QuickAccessPreference = { dismissed: false };

export function readQuickAccess(): QuickAccessPreference {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    // Older saves also listed unpinned modules; only `dismissed` still counts.
    return { dismissed: stored?.dismissed === true };
  } catch {
    return FIRST_VISIT;
  }
}

function writeQuickAccess(preference: QuickAccessPreference) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch {
    // The choice still applies for this page load.
  }
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";
const BUTTON = `rounded-md border border-observatory-amber/40 px-3 py-2 font-mono text-xs text-observatory-amber hover:bg-observatory-amber/10 [@media(pointer:coarse)]:min-h-11 ${FOCUS}`;

/**
 * The Recruiter desktop. First visit shows the quick access panel (the
 * dashboard); dismissing it leaves a clean desktop with the featured project
 * icons (`desktop`). Compact screens keep identity and primary actions after dismissal.
 */
export function QuickAccessDesktop({
  desktop: desktopIcons,
  compact = false,
  ...props
}: RecruiterDashboardProps & { compact?: boolean; desktop?: React.ReactNode }) {
  const desktop = useIsDesktop();
  // Mounted only on the client, after boot, so reading storage here is safe.
  const [preference, setPreference] = useState(readQuickAccess);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef<"reopen" | "panel" | null>(null);
  const panelOpen = !preference.dismissed;

  const update = useCallback(
    (change: (current: QuickAccessPreference) => QuickAccessPreference) =>
      setPreference((current) => {
        const next = change(current);
        writeQuickAccess(next);
        return next;
      }),
    [],
  );

  const dismiss = useCallback(() => {
    moveFocus.current = "reopen";
    update((current) => ({ ...current, dismissed: true }));
  }, [update]);

  const reopen = useCallback(() => {
    moveFocus.current = "panel";
    const state = useObservatoryStore.getState();
    state.windows
      .filter((item) => !item.isMinimized)
      .forEach((item) => state.minimizeWindow(item.id));
    update((current) => ({ ...current, dismissed: false }));
  }, [update]);

  useEffect(() => {
    if (moveFocus.current === "reopen") reopenRef.current?.focus();
    if (moveFocus.current === "panel") rootRef.current?.focus();
    moveFocus.current = null;
  }, [preference.dismissed]);

  const [commands] = useState(() => [
    {
      id: "quick-access.open",
      label: "Open Quick Access",
      description: "Show the quick access panel again.",
      keywords: ["quick", "access", "panel", "desktop"],
      execute: reopen,
    },
  ]);
  useShellCommands(commands);

  // Escape, or a click on the empty desktop, dismisses the panel. Windows,
  // dialogs and the dock come first: while any is up, neither does anything.
  useEffect(() => {
    if (preference.dismissed) return;
    const busy = () =>
      document.querySelector('[role="dialog"]') !== null ||
      useObservatoryStore.getState().windows.some((item) => !item.isMinimized);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy()) dismiss();
    };
    const onClick = (event: MouseEvent) => {
      const surface = document.querySelector("[data-shell-surface]");
      const target = event.target as HTMLElement;
      if (!surface?.contains(target) || rootRef.current?.contains(target))
        return;
      if (target.closest("a, button, section, nav") || busy()) return;
      dismiss();
    };
    // Capture: runs before an open dialog's own handler removes it.
    window.addEventListener("keydown", onKey, true);
    if (desktop) window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("click", onClick, true);
    };
  }, [desktop, preference.dismissed, dismiss]);

  if (compact)
    return (
      <div ref={rootRef} tabIndex={-1} className="outline-none">
        <CompactRecruiter
          {...props}
          expanded={panelOpen}
          onDismiss={dismiss}
          onRestore={reopen}
          restoreRef={reopenRef}
        />
      </div>
    );

  if (panelOpen) {
    return (
      <div ref={rootRef} tabIndex={-1} className="outline-none">
        {!desktop && (
          <div className="mb-3 flex justify-end">
            <button type="button" className={BUTTON} onClick={dismiss}>
              Close quick access <span aria-hidden="true">×</span>
            </button>
          </div>
        )}
        <RecruiterDashboard
          {...props}
          onDismiss={desktop ? dismiss : undefined}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <h1 className="sr-only">Recruiter desktop</h1>
      <div className="mt-4 flex justify-center">
        <button
          ref={reopenRef}
          type="button"
          className={BUTTON}
          onClick={reopen}
        >
          Open quick access
        </button>
      </div>
      {desktopIcons}
    </div>
  );
}
