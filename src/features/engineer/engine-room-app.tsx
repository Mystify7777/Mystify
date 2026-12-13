"use client";

import React from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { EngineRoom } from "@/features/engineer/engine-room";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * The Engine Room as a window: the shell's entry point into the feature. The
 * shell owns what the window is pointed at (`intent`) and hears about project
 * changes through `navigate`, so reopening the window returns to the same
 * project. Opening a project goes through the shell's own `projects.open.<id>`
 * command, so it is the same Projects window the palette and the dock open.
 */
export function EngineRoomApp({ intent, navigate }: AppProps) {
  return (
    <EngineRoom
      intent={intent}
      onNavigate={navigate}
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
