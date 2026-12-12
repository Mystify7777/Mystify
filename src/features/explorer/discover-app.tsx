"use client";

import React from "react";
import { ExplorerExperience } from "@/features/explorer/explorer-experience";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * The existing Explorer catalogue, opened as a window. Opening a project goes
 * through the shell's own `projects.open.<id>` command, as the palette does.
 */
export function DiscoverApp() {
  return (
    <ExplorerExperience
      onOpenProject={(projectId) =>
        useObservatoryStore
          .getState()
          .commands.find(
            (command) => command.id === `projects.open.${projectId}`,
          )
          ?.execute()
      }
    />
  );
}
