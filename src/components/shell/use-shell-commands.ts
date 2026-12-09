"use client";

import { useEffect } from "react";
import type { CommandAction } from "@/components/shell/types";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Registers a list of commands for the lifetime of the caller. Memoize the
 * array: commands are re-registered whenever its identity changes.
 */
export function useShellCommands(commands: readonly CommandAction[]) {
  const registerCommand = useObservatoryStore((state) => state.registerCommand);
  const unregisterCommand = useObservatoryStore(
    (state) => state.unregisterCommand,
  );

  useEffect(() => {
    for (const command of commands) registerCommand(command);
    return () => {
      for (const command of commands) unregisterCommand(command.id);
    };
  }, [commands, registerCommand, unregisterCommand]);
}
