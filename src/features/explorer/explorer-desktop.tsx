"use client";

import React from "react";
import {
  ModeDesktop,
  type DesktopLauncher,
} from "@/components/shell/mode-desktop";

/** Explorer's starting surface: nothing open until the visitor chooses. */
export function ExplorerDesktop({
  launchers,
}: {
  launchers: readonly DesktopLauncher[];
}) {
  return (
    <ModeDesktop
      label="Explorer desktop"
      hint="Nothing is open. Choose where to look."
      accent="explorer"
      launchers={launchers}
    />
  );
}
