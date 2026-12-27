import { useSyncExternalStore } from "react";
import {
  EMPTY_DISCOVERY,
  type DiscoveryState,
  type NodeId,
} from "@/features/observatory-index/types";
import { getNode, getWorld } from "@/features/observatory-index/world";

export const DISCOVERY_KEY = "observatory.discovery";

/** The approved discovery paths. HaloTask waits on #145. */
export const DISCOVERIES = [
  {
    id: "aquaveda-evolution",
    title: "AquaVeda: v0 → v1 → v2",
    opens: "aquaveda-v2",
    nodes: [
      "project:aquaveda-v0",
      "project:aquaveda-v1",
      "project:aquaveda-v2",
    ],
  },
] as const;

/** Used when storage is blocked, so history still lasts for the visit. */
let memory: string | null = null;
let cache: { raw: string | null; state: DiscoveryState } | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(DISCOVERY_KEY);
  } catch {
    return memory;
  }
}

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((v): v is string => typeof v === "string"))]
    : [];

/** Anything unreadable, unknown or removed since it was saved is ignored. */
export function loadDiscovery(): DiscoveryState {
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.state;
  let state: DiscoveryState = EMPTY_DISCOVERY;
  try {
    const saved = JSON.parse(raw ?? "null");
    if (saved?.version === 1) {
      state = {
        version: 1,
        catalogued: strings(saved.catalogued).filter((id) =>
          getNode(getWorld(), id),
        ),
        opened: strings(saved.opened).filter((id) =>
          DISCOVERIES.some((d) => d.id === id),
        ),
      };
    }
  } catch {
    // Not JSON: start empty.
  }
  cache = { raw, state };
  return state;
}

function save(raw: string | null) {
  memory = null;
  try {
    if (raw === null) window.localStorage.removeItem(DISCOVERY_KEY);
    else window.localStorage.setItem(DISCOVERY_KEY, raw);
  } catch {
    // Blocked: hold it in memory until the page closes.
    memory = raw;
  }
  listeners.forEach((listener) => listener());
}

function add(field: "catalogued" | "opened", id: string) {
  const state = loadDiscovery();
  if (state[field].includes(id)) return;
  save(JSON.stringify({ ...state, [field]: [...state[field], id] }));
}

export const catalogueNode = (id: NodeId) => add("catalogued", id);
export const openDiscovery = (id: string) => add("opened", id);
export const clearDiscovery = () => save(null);

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const useDiscovery = () =>
  useSyncExternalStore(subscribe, loadDiscovery, () => EMPTY_DISCOVERY);
