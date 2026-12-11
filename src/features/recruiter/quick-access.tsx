"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useShellCommands } from "@/components/shell/use-shell-commands";
import { useIsDesktop } from "@/components/shell/window-manager";
import { profileData } from "@/data/profile/data";
import { getProjects } from "@/data/registry/store";
import { getRecruiterCardModels } from "@/features/recruiter/flagship-content";
import {
  RecruiterDashboard,
  type RecruiterDashboardProps,
} from "@/features/recruiter/recruiter-dashboard";
import {
  RECRUITER_IDENTITY,
  RECRUITER_RESUME_PATH,
} from "@/features/recruiter/recruiter-content";
import { useObservatoryStore } from "@/state/use-observatory-store";

const STORAGE_KEY = "observatory.quickAccess";
const MODULES = ["profile", "projects", "contact"] as const;
type ModuleId = (typeof MODULES)[number];

const TITLES: Record<ModuleId, string> = {
  profile: "Profile",
  projects: "Featured work",
  contact: "Let's connect",
};

/** The only visitor preference kept here: panel dismissed, modules unpinned. */
export interface QuickAccessPreference {
  dismissed: boolean;
  unpinned: ModuleId[];
}

const FIRST_VISIT: QuickAccessPreference = { dismissed: false, unpinned: [] };

export function readQuickAccess(): QuickAccessPreference {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    return {
      dismissed: stored?.dismissed === true,
      unpinned: MODULES.filter((id) => stored?.unpinned?.includes?.(id)),
    };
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
const BUTTON = `rounded-lg border border-observatory-amber/40 px-3 py-2 font-mono text-xs text-observatory-amber hover:bg-observatory-amber/10 [@media(pointer:coarse)]:min-h-11 ${FOCUS}`;

/**
 * The Recruiter desktop. First visit shows the quick access panel (the
 * dashboard); dismissing it leaves pinned modules. Small screens always get
 * the full dashboard.
 */
export function QuickAccessDesktop(props: RecruiterDashboardProps) {
  const desktop = useIsDesktop();
  // Mounted only on the client, after boot, so reading storage here is safe.
  const [preference, setPreference] = useState(readQuickAccess);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef<"reopen" | "panel" | null>(null);
  const panelOpen = !desktop || !preference.dismissed;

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
    if (!desktop || preference.dismissed) return;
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
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("click", onClick, true);
    };
  }, [desktop, preference.dismissed, dismiss]);

  if (panelOpen) {
    return (
      <div ref={rootRef} tabIndex={-1} className="outline-none">
        <RecruiterDashboard {...props} />
        {desktop ? (
          <p className="mt-4 text-center">
            <button type="button" className={BUTTON} onClick={dismiss}>
              Dismiss quick access (Esc)
            </button>
          </p>
        ) : null}
      </div>
    );
  }

  const pinned = MODULES.filter((id) => !preference.unpinned.includes(id));
  const setPinned = (id: ModuleId, pin: boolean) =>
    update((current) => ({
      ...current,
      unpinned: pin
        ? current.unpinned.filter((item) => item !== id)
        : [...current.unpinned, id],
    }));

  const content: Record<ModuleId, React.ReactNode> = {
    profile: (
      <>
        <p className="text-sm text-observatory-ink">
          {profileData.name} · {RECRUITER_IDENTITY.role}
        </p>
        <button type="button" className={BUTTON} onClick={props.onOpenProfile}>
          Open profile
        </button>
      </>
    ),
    projects: (
      <>
        <ul className="space-y-1">
          {getRecruiterCardModels(getProjects()).map((project) => (
            <li key={project.projectId}>
              <button
                type="button"
                className={`rounded text-sm text-observatory-ink underline-offset-4 hover:underline ${FOCUS}`}
                onClick={() => props.onViewProject?.(project.projectId)}
              >
                {project.name}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={BUTTON}
          onClick={props.onBrowseProjects}
        >
          Explore projects
        </button>
      </>
    ),
    contact: (
      <>
        <a className={BUTTON} href={RECRUITER_RESUME_PATH} download>
          Download resume
        </a>
        <button type="button" className={BUTTON} onClick={props.onContact}>
          Get in touch
        </button>
      </>
    ),
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <h1 className="sr-only">Recruiter desktop</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {pinned.map((id) => (
          <section
            key={id}
            aria-label={TITLES[id]}
            className="flex flex-col gap-3 rounded-observatory border border-observatory-amber/30 bg-observatory-panel/95 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-observatory-amber">
                {TITLES[id]}
              </h2>
              <button
                type="button"
                aria-label={`Unpin ${TITLES[id]}`}
                className={`rounded px-2 font-mono text-[11px] text-observatory-muted hover:text-observatory-ink ${FOCUS}`}
                onClick={() => {
                  setPinned(id, false);
                  reopenRef.current?.focus();
                }}
              >
                Unpin
              </button>
            </div>
            {content[id]}
          </section>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button
          ref={reopenRef}
          type="button"
          className={BUTTON}
          onClick={reopen}
        >
          Open quick access
        </button>
        {preference.unpinned.map((id) => (
          <button
            key={id}
            type="button"
            className={BUTTON}
            onClick={() => setPinned(id, true)}
          >
            Pin {TITLES[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
