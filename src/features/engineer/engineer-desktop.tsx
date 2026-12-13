"use client";

import React from "react";
import {
  DesktopIcons,
  type DesktopIcon,
} from "@/components/shell/desktop-icons";

export type { DesktopIcon };

/** Engineer's starting surface: live projects. Apps are in the dock. */
export function EngineerDesktop({ icons }: { icons: readonly DesktopIcon[] }) {
  return (
    <DesktopIcons
      label="Engineer desktop"
      hint="Live projects open in a window. Apps are in the dock."
      accent="engineer"
      icons={icons}
    />
  );
}
