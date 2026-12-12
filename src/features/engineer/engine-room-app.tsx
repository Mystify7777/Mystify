"use client";

import React from "react";
import { HaloQueueInvestigation } from "@/features/engineer/halo-queue-investigation";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * The Engine Room as a window. Its project link goes through the shell's own
 * `projects.open.<id>` command, so it opens the same Projects window as the
 * palette and the dock.
 */
export function EngineRoomApp() {
  return (
    <HaloQueueInvestigation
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
