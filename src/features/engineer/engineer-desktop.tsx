"use client";

import React from "react";
import {
  ModeDesktop,
  type DesktopLauncher,
} from "@/components/shell/mode-desktop";

export type { DesktopLauncher };

/** Engineer's starting surface. */
export function EngineerDesktop({
  launchers,
}: {
  launchers: readonly DesktopLauncher[];
}) {
  return (
    <ModeDesktop
      label="Engineer desktop"
      hint="Nothing is open. Choose something to inspect."
      accent="engineer"
      launchers={launchers}
    />
  );
}
