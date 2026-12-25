"use client";

import React, { useLayoutEffect, useState } from "react";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { RecoveryTerminal } from "@/features/terminal/recovery-terminal";
import {
  DELETION_CHANGE_EVENT,
  SIMULATED_DELETION_KEY,
  isSimulatedDeletion,
} from "@/features/terminal/simulated-deletion";

/**
 * Chooses between the Observatory and the "deleted" recovery screen before
 * the shell is mounted, so a reload while deleted never starts the ordinary
 * interface, even for a moment. The server sends a plain dark screen; the
 * browser's saved flag is read before the first paint of the real page.
 */
export function ObservatoryGate({
  delivery = null,
}: { delivery?: "inbox" | "webhook" | null } = {}) {
  const [screen, setScreen] = useState<"checking" | "normal" | "deleted">(
    "checking",
  );

  useLayoutEffect(() => {
    const read = () => setScreen(isSimulatedDeletion() ? "deleted" : "normal");
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === SIMULATED_DELETION_KEY) read();
    };
    read();
    window.addEventListener(DELETION_CHANGE_EVENT, read);
    // Another tab deleted or restored it.
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(DELETION_CHANGE_EVENT, read);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  if (screen === "checking") return <div className="min-h-dvh bg-black" />;
  if (screen === "deleted") return <RecoveryTerminal />;
  return <ObservatoryShell delivery={delivery} />;
}
