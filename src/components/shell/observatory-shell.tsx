"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CommandPalette } from "@/components/shell/command-palette";
import { Dock } from "@/components/shell/dock";
import { ModeSelector } from "@/components/modes/mode-selector";
import { Notifications } from "@/components/shell/notifications";
import { StatusBar } from "@/components/shell/status-bar";
import { WindowManager } from "@/components/shell/window-manager";
import { useShellCommand } from "@/components/shell/use-shell-command";
import { useShellCommands } from "@/components/shell/use-shell-commands";
import { RecruiterBootSequence } from "@/features/recruiter/boot-sequence";
import { RecruiterWorkspace } from "@/features/recruiter/recruiter-workspace";
import { HaloQueueInvestigation } from "@/features/engineer";
import { ExplorerExperience } from "@/features/explorer";
import { getProjects } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import { ProjectsApp } from "@/features/projects/projects-app";
import { ObservatoryBootSequence } from "@/features/observatory-boot/boot-sequence";
import { useObservatoryStore } from "@/state/use-observatory-store";

const PLACEHOLDER_WINDOW = {
  id: "foundation",
  title: "Foundation",
  appId: "foundation",
};

const SHELL_BUTTON =
  "rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-muted transition duration-observatory hover:bg-white/5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

// The shell owns which project the shared Projects App shows. Recruiter cards
// and the evolution chain both request a project through the same callback.
const PROJECTS_WINDOW = {
  id: "projects",
  title: "Projects",
  appId: "projects",
};

export function ObservatoryShell() {
  const mode = useObservatoryStore((state) => state.mode);
  const hydrateMode = useObservatoryStore((state) => state.hydrateMode);
  const openWindow = useObservatoryStore((state) => state.openWindow);
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [observatoryBootComplete, setObservatoryBootComplete] = useState(false);
  const [recruiterBootComplete, setRecruiterBootComplete] = useState(false);
  const [requestedProjectId, setRequestedProjectId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    hydrateMode();
  }, [hydrateMode]);

  useEffect(() => {
    if (mode !== "recruiter") {
      setRecruiterBootComplete(false);
    }
  }, [mode]);

  const completeObservatoryBoot = useCallback(() => {
    setObservatoryBootComplete(true);
  }, []);

  const completeRecruiterBoot = useCallback(() => {
    setRecruiterBootComplete(true);
  }, []);

  const openProjects = useCallback(
    (projectId: string) => {
      setRequestedProjectId(projectId);
      openWindow(PROJECTS_WINDOW);
    },
    [openWindow],
  );

  const showProjectsIndex = useCallback(() => {
    setRequestedProjectId(null);
    openWindow(PROJECTS_WINDOW);
  }, [openWindow]);

  // A shared link (?project=<id>) opens that project once. It waits for boot
  // and for a mode, so first-time visitors still choose their perspective and
  // the project renders at that depth. Unknown ids reach the not-found view.
  const linkHandled = useRef(false);
  useEffect(() => {
    if (!observatoryBootComplete || mode === null || linkHandled.current)
      return;
    linkHandled.current = true;
    const projectId = new URLSearchParams(window.location.search).get(
      "project",
    );
    if (projectId) openProjects(projectId);
  }, [observatoryBootComplete, mode, openProjects]);

  // The dock returns to an open (or minimized) Projects window where the
  // visitor left it; otherwise it opens the index.
  const openProjectsFromDock = useCallback(() => {
    const isOpen = useObservatoryStore
      .getState()
      .windows.some((item) => item.id === PROJECTS_WINDOW.id && item.isOpen);
    if (isOpen) restoreWindow(PROJECTS_WINDOW.id);
    else showProjectsIndex();
  }, [restoreWindow, showProjectsIndex]);

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  // Direct navigation: one command to open the index, plus one per registry
  // project, so any project can be reached deterministically by its id.
  const projectCommands = useMemo(
    () => [
      {
        id: "projects.open",
        label: "Open Projects",
        description: "Browse every project in the portfolio.",
        keywords: ["projects", "index", "portfolio", "browse"],
        execute: showProjectsIndex,
      },
      ...getProjects().map((project) => ({
        id: `projects.open.${project.id}`,
        label: `Open project: ${projectLabel(project)}`,
        description: project.entryQuestion ?? project.summary,
        keywords: [
          "project",
          project.name,
          ...(project.engineeringIdentity ? [project.engineeringIdentity] : []),
        ],
        execute: () => openProjects(project.id),
      })),
    ],
    [openProjects, showProjectsIndex],
  );
  useShellCommands(projectCommands);

  const command = useMemo(
    () => ({
      id: "shell.open-palette",
      label: "Open Command Palette",
      description: "Search registered Observatory actions.",
      keywords: ["command", "palette", "search"],
      execute: openPalette,
    }),
    [openPalette],
  );
  useShellCommand(command);

  const foundationCommand = useMemo(
    () => ({
      id: "foundation.open",
      label: "Open Foundation",
      description: "Open the placeholder application window.",
      keywords: ["foundation", "window", "shell"],
      execute: () => openWindow(PLACEHOLDER_WINDOW),
    }),
    [openWindow],
  );
  useShellCommand(foundationCommand);

  return (
    <main className="relative min-h-screen overflow-hidden bg-observatory-surface font-sans text-observatory-ink">
      <StatusBar />

      <div className="relative min-h-[calc(100vh-2.5rem)]">
        {!observatoryBootComplete ? (
          <ObservatoryBootSequence onComplete={completeObservatoryBoot} />
        ) : (
          <>
            <div
              className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(201,146,74,0.08),transparent_32%)]"
              aria-hidden="true"
            />

            <div className="relative mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-7xl items-center justify-center p-4 pb-24 sm:p-8 sm:pb-24">
              <motion.div
                className="w-full"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {mode === null ? (
                  <ModeSelector />
                ) : mode === "recruiter" && !recruiterBootComplete ? (
                  <RecruiterBootSequence onComplete={completeRecruiterBoot} />
                ) : (
                  <div className="space-y-4">
                    <nav aria-label="Portfolio" className="flex justify-end">
                      <button
                        type="button"
                        className={SHELL_BUTTON}
                        onClick={showProjectsIndex}
                      >
                        Browse all projects
                      </button>
                    </nav>

                    {mode === "recruiter" ? (
                      <RecruiterWorkspace onViewProject={openProjects} />
                    ) : mode === "explorer" ? (
                      <ExplorerExperience onOpenProject={openProjects} />
                    ) : (
                      <>
                        <HaloQueueInvestigation />
                        <div className="flex justify-center">
                          <button
                            type="button"
                            className={SHELL_BUTTON}
                            onClick={() => openProjects("halotask")}
                          >
                            Open the HaloTask Pro project
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}

        {observatoryBootComplete ? (
          <WindowManager windowId={PROJECTS_WINDOW.id}>
            <ProjectsApp
              projectId={requestedProjectId}
              onSelectProject={setRequestedProjectId}
              onShowIndex={() => setRequestedProjectId(null)}
            />
          </WindowManager>
        ) : null}

        {observatoryBootComplete ? (
          <WindowManager windowId={PLACEHOLDER_WINDOW.id}>
            <div className="space-y-3">
              <p className="text-sm text-observatory-ink">
                Placeholder application surface.
              </p>
              <p className="text-xs leading-5 text-observatory-muted">
                This window exists only to prove the shared lifecycle contract.
                Project knowledge and mode-specific behavior do not belong in
                the shell.
              </p>
            </div>
          </WindowManager>
        ) : null}
      </div>

      {observatoryBootComplete ? (
        <>
          <Notifications />
          <Dock
            projects={
              mode === null
                ? undefined
                : {
                    windowId: PROJECTS_WINDOW.id,
                    onOpen: openProjectsFromDock,
                  }
            }
            onOpenPalette={mode === null ? undefined : openPalette}
          />
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
          />
        </>
      ) : null}
    </main>
  );
}
