"use client";

import React from "react";
import { ExplorerExperience } from "@/features/explorer/explorer-experience";
import { projectLabel } from "@/features/projects/portfolio";
import { registrySources } from "@/features/projects/sources";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Opens a project in the shared Projects window by its stable registry id,
 * through the shell's own `projects.open.<id>` command, as the palette does.
 * The shell decides what opening means (it applies the window budget and
 * explains a refusal), so Discover never opens windows itself.
 *
 * If the shell has no such command Discover says so, rather than leaving the
 * visitor with a button that does nothing.
 */
export function openProjectInShell(projectId: string) {
  const state = useObservatoryStore.getState();
  const command = state.commands.find(
    (item) => item.id === `projects.open.${projectId}`,
  );
  if (command) {
    command.execute();
    return;
  }

  const project = registrySources.getProject(projectId);
  state.addNotification({
    id: `discover-open-${projectId}-${Date.now()}`,
    createdAt: Date.now(),
    severity: "warning",
    appIds: ["discover"],
    message: `${project ? projectLabel(project) : projectId} could not be opened from here. Try the Projects window.`,
  });
}

/** The existing Explorer catalogue, opened as a window. */
export function DiscoverApp() {
  return <ExplorerExperience onOpenProject={openProjectInShell} />;
}
