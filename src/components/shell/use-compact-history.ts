import { useEffect, useRef, useState } from "react";
import { appRegistry } from "./apps/app-registry";
import { appTitle, surfacesIn } from "./apps/registry";
import { getLiveProjects } from "@/features/live/live-projects";
import { getProject, getProjects } from "@/data/registry/store";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore as store } from "@/state/use-observatory-store";
import { useIsDesktop } from "./window-manager";
import type { ShellWindow } from "./types";

type Frame = {
  windows: ShellWindow[];
  activeWindowId: string | null;
  project: string | null;
};

const key = "observatoryWindow";
type Marker = {
  version: 2;
  session: string;
  index: number;
  id: string | null;
  project: string | null;
  mode: ObservatoryMode;
  url: string;
};

function marker(): Marker | undefined {
  const entry = history.state?.[key];
  if (
    entry?.version === 2 &&
    entry?.url === location.href &&
    typeof entry.session === "string" &&
    (entry.id === null || typeof entry.id === "string") &&
    (entry.project === null || typeof entry.project === "string") &&
    Number.isSafeInteger(entry.index) &&
    entry.index >= 0 &&
    entry.index < history.length
  )
    return entry;
}

function write(
  session: string,
  index: number,
  frame: Frame,
  mode: ObservatoryMode,
  replace = index === 0,
) {
  const entry: Marker = {
    version: 2,
    session,
    index,
    id: frame.activeWindowId,
    project: frame.activeWindowId === "projects" ? frame.project : null,
    mode,
    url: location.href,
  };
  const state = { ...history.state, [key]: entry };
  if (replace) history.replaceState(state, "");
  else history.pushState(state, "");
}

// Browser state carries only safe destination identifiers. After a reload the
// shell can rebuild the visible destination without serializing app contents.
function frameFromMarker(entry: Marker, mode: ObservatoryMode): Frame | null {
  if (entry.mode !== mode) return null;
  if (entry.id === null)
    return { windows: [], activeWindowId: null, project: null };
  const app = appRegistry.get(entry.id);
  const live = getLiveProjects(getProjects(), mode).find(
    (item) => item.windowId === entry.id,
  );
  if (app && !surfacesIn(app, mode)) return null;
  if (!app && entry.id !== "projects" && entry.id !== "contact" && !live)
    return null;
  const title = app
    ? appTitle(app, mode)
    : (live?.title ?? (entry.id === "projects" ? "Projects" : "Contact"));
  const project =
    entry.id === "projects" && entry.project && getProject(entry.project)
      ? entry.project
      : null;
  return {
    windows: [
      {
        id: entry.id,
        appId: app?.id ?? (live ? "live" : entry.id),
        title,
        isOpen: true,
        isMinimized: false,
        zIndex: 1,
      },
    ],
    activeWindowId: entry.id,
    project,
  };
}

export function useCompactHistory(
  project: string | null,
  select: (id: string | null) => void,
) {
  const desktop = useIsDesktop();
  const mode = store((s) => s.mode);
  const windows = store((s) => s.windows);
  const activeWindowId = store((s) => s.activeWindowId);
  const stack = useRef<{
    session: string;
    frames: Frame[];
    index: number;
    pending: boolean;
    collapse: { kind: "close" | "list"; id: string; frame: Frame } | null;
  } | null>(null);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    if (desktop || !mode) return;
    const nav: NonNullable<typeof stack.current> = {
      session:
        marker()?.mode === mode
          ? marker()!.session
          : crypto.getRandomValues(new Uint32Array(4)).join("-"),
      frames: [],
      index: marker()?.mode === mode ? marker()!.index : 0,
      pending: false,
      collapse: null,
    };
    stack.current = nav;
    const current = marker();
    if (current?.session === nav.session && current.mode === mode) {
      const restored = frameFromMarker(current, mode);
      if (restored) {
        nav.frames[current.index] = restored;
        nav.pending = true;
        select(restored.project);
        store.setState({
          windows: restored.windows,
          activeWindowId: restored.activeWindowId,
        });
        queueMicrotask(() => {
          nav.pending = false;
          refresh((n) => n + 1);
        });
      }
    }
    function onPop() {
      const entry = marker();
      nav.pending = false;
      const collapse = nav.collapse;
      if (collapse && entry?.session === nav.session && entry.mode === mode) {
        const sameApp = entry.id === collapse.id;
        const consume =
          sameApp && (collapse.kind === "close" || entry.project !== null);
        if (consume) {
          nav.index = entry.index;
          nav.frames[entry.index] = collapse.frame;
          write(nav.session, entry.index, collapse.frame, mode, true);
          if (entry.index > 0) {
            nav.pending = true;
            history.go(-1);
            return;
          }
        }
      }
      nav.collapse = null;
      if (!entry || entry.session !== nav.session || entry.mode !== mode) {
        nav.frames = [];
        nav.index = 0;
        refresh((n) => n + 1);
        return;
      }
      const frame = nav.frames[entry.index] ?? frameFromMarker(entry, mode);
      if (!frame) return;
      nav.frames[entry.index] = frame;
      nav.index = entry.index;
      if (frame.activeWindowId !== entry.id || frame.project !== entry.project)
        write(nav.session, nav.index, frame, mode, true);
      select(frame.project);
      store.setState({
        windows: frame.windows,
        activeWindowId: frame.activeWindowId,
      });
    }
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      stack.current = null;
    };
  }, [desktop, mode, select]);

  useEffect(() => {
    const nav = stack.current;
    if (!nav || nav.pending || !mode) return;
    const entry = marker();
    const frame = {
      windows,
      activeWindowId,
      project: activeWindowId === "projects" ? project : null,
    };
    if (!nav.frames.length || entry?.session !== nav.session) {
      // Reload, reset or mode change. Unwind only our own same-URL entries
      // before recording a fresh launch (including a shared project link).
      if (entry?.index && entry.session !== nav.session) {
        nav.pending = true;
        history.go(-entry.index);
        return;
      }
      if (!activeWindowId) return;
      nav.index = 0;
      nav.frames = [
        {
          windows: windows.filter((w) => w.isMinimized || !w.isOpen),
          activeWindowId: null,
          project: null,
        },
      ];
      write(nav.session, 0, nav.frames[0], mode);
    }
    const previous = nav.frames[nav.index];
    const id = previous.activeWindowId;
    const sameApp = id === activeWindowId;
    if (sameApp && (id !== "projects" || previous.project === project)) {
      nav.frames[nav.index] = frame;
      return;
    }

    // A close/minimize consumes all adjacent detail entries for that app.
    // Going to the Projects list from a detail consumes just its detail trail.
    const leaving =
      id && !windows.some((w) => w.id === id && w.isOpen && !w.isMinimized);
    const list = sameApp && id === "projects" && !project;
    if (nav.index && (leaving || list)) {
      let to = nav.index - 1;
      while (
        to > 0 &&
        nav.frames[to]?.activeWindowId === id &&
        (leaving || nav.frames[to]?.project)
      )
        to--;
      // A handoff replaces Profile in place. Only consume its entry when
      // the destination is already the screen directly underneath it.
      if (
        leaving &&
        id === "profile" &&
        (activeWindowId === "projects" || activeWindowId === "contact") &&
        (nav.frames[to]?.activeWindowId !== activeWindowId ||
          nav.frames[to]?.project !== project)
      ) {
        nav.frames[nav.index] = frame;
        write(nav.session, nav.index, frame, mode, true);
        return;
      }
      if (leaving || list) {
        // Replace the detail before moving back so a later reload cannot
        // resurrect a destination the visitor explicitly left.
        write(nav.session, nav.index, frame, mode, true);
        if (!nav.frames[to])
          nav.collapse = { kind: leaving ? "close" : "list", id, frame };
        nav.frames[to] = frame;
        nav.pending = true;
        history.go(to - nav.index);
        return;
      }
    }
    nav.frames.splice(++nav.index, Infinity, frame);
    write(nav.session, nav.index, frame, mode);
  }, [activeWindowId, windows, project, desktop, mode, revision]);
}
