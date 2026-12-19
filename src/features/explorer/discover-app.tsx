"use client";

import React from "react";
import { ExplorerExperience } from "@/features/explorer/explorer-experience";
import { openProjectInShell } from "@/features/projects/open-in-shell";

/** The existing Explorer catalogue, opened as a window. */
export function DiscoverApp() {
  return (
    <ExplorerExperience
      onOpenProject={(projectId) => openProjectInShell(projectId, "discover")}
    />
  );
}
