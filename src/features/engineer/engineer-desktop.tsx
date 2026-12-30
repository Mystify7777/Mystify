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
    <>
      <h1 className="sr-only">Engineer desktop</h1>
      <DesktopIcons
        label="Engineer desktop"
        hint="Select a project to see its details."
        accent="engineer"
        icons={icons}
      />
    </>
  );
}
