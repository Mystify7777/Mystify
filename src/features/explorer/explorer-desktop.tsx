"use client";

import React from "react";
import {
  DesktopIcons,
  type DesktopIcon,
} from "@/components/shell/desktop-icons";

/** Explorer's starting surface: live projects. Apps are in the dock. */
export function ExplorerDesktop({ icons }: { icons: readonly DesktopIcon[] }) {
  return (
    <>
      <h1 className="sr-only">Explorer desktop</h1>
      <DesktopIcons
        label="Explorer desktop"
        hint="Projects open as details. Apps are in the dock."
        accent="explorer"
        icons={icons}
      />
    </>
  );
}
