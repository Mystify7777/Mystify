"use client";

import React from "react";
import {
  DesktopIcons,
  type DesktopIcon,
} from "@/components/shell/desktop-icons";

/** Explorer's starting surface: live projects. Apps are in the dock. */
export function ExplorerDesktop({ icons }: { icons: readonly DesktopIcon[] }) {
  return (
    <DesktopIcons
      label="Explorer desktop"
      hint="Live projects open in a window. Apps are in the dock."
      accent="explorer"
      icons={icons}
    />
  );
}
