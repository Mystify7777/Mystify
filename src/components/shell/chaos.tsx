"use client";

import React, { type ReactNode } from "react";
import { create } from "zustand";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Chaos controls: Engineer can switch Observatory components off to see what
 * depends on what. These are real switches, not a simulation: a component that
 * is off is not rendered. Nothing is stored; leaving Engineer, or reloading,
 * puts everything back.
 */
export const CHAOS_COMPONENTS = [
  {
    id: "background",
    label: "Environment backdrop",
    detail: "The mode image and shading behind everything.",
  },
  {
    id: "readout",
    label: "Status readout",
    detail: "The one-line message in the middle of the top bar.",
  },
  {
    id: "connection",
    label: "Connection indicator",
    detail: "The dot and panel showing what the browser reports.",
  },
  {
    id: "fps",
    label: "FPS counter",
    detail: "Frame rate measured while it is on.",
  },
  {
    id: "notifications",
    label: "Notifications",
    detail: "Toasts and the bell. Notices keep arriving, unseen.",
  },
  {
    id: "palette",
    label: "Command palette",
    detail: "Ctrl+K, the search button and the Commands launcher.",
  },
  {
    id: "dock",
    label: "Dock",
    detail: "The application launcher along the bottom.",
  },
  {
    id: "strip",
    label: "Log strip",
    detail: "The bottom readout. The log itself keeps recording.",
  },
  {
    id: "windows",
    label: "Windows",
    detail: "Hides every open window. They keep their state.",
  },
] as const;

export type ChaosId = (typeof CHAOS_COMPONENTS)[number]["id"];

interface ChaosState {
  /** Components currently switched off. */
  off: readonly ChaosId[];
  panelOpen: boolean;
  toggle: (id: ChaosId) => void;
  restoreAll: () => void;
  openPanel: () => void;
  closePanel: () => void;
}

export const useChaos = create<ChaosState>((set) => ({
  off: [],
  panelOpen: false,
  toggle: (id) =>
    set((state) => ({
      off: state.off.includes(id)
        ? state.off.filter((item) => item !== id)
        : [...state.off, id],
    })),
  restoreAll: () => set({ off: [] }),
  openPanel: () => set({ panelOpen: true }),
  closePanel: () => set({ panelOpen: false }),
}));

// Leaving Engineer puts everything back, so no one is left with a missing dock.
if (typeof window !== "undefined") {
  useObservatoryStore.subscribe((state, previous) => {
    if (previous.mode === "engineer" && state.mode !== "engineer") {
      useChaos.setState({ off: [], panelOpen: false });
    }
  });
}

/** True while Engineer has switched this component off. */
export function useChaosOff(id: ChaosId): boolean {
  const engineer = useObservatoryStore((state) => state.mode === "engineer");
  return useChaos((state) => engineer && state.off.includes(id));
}

/** How many components are switched off right now. */
export function useChaosCount(): number {
  const engineer = useObservatoryStore((state) => state.mode === "engineer");
  return useChaos((state) => (engineer ? state.off.length : 0));
}

/** Renders its children unless Engineer has switched `id` off. */
export function ChaosGate({
  id,
  children,
}: {
  id: ChaosId;
  children: ReactNode;
}) {
  return useChaosOff(id) ? null : <>{children}</>;
}
