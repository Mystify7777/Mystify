import { useEffect, useRef, useState } from "react";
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
  session: string;
  index: number;
  id: string | null;
  url: string;
};

function marker(): Marker | undefined {
  const entry = history.state?.[key];
  if (
    entry?.url === location.href &&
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
  replace = index === 0,
) {
  const entry: Marker = {
    session,
    index,
    id: frame.activeWindowId,
    url: location.href,
  };
  const state = { ...history.state, [key]: entry };
  if (replace) history.replaceState(state, "");
  else history.pushState(state, "");
}

// Browser state only carries a cursor. Forward can restore only snapshots
// captured by this mounted shell, in this mode, on this exact URL.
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
  } | null>(null);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    if (desktop || !mode) return;
    const nav: NonNullable<typeof stack.current> = {
      session: crypto.getRandomValues(new Uint32Array(4)).join("-"),
      frames: [],
      index: 0,
      pending: false,
    };
    stack.current = nav;
    function onPop() {
      const entry = marker();
      nav.pending = false;
      if (!entry || entry.session !== nav.session || !nav.frames[entry.index]) {
        nav.frames = [];
        nav.index = 0;
        refresh((n) => n + 1);
        return;
      }
      const frame = nav.frames[entry.index];
      nav.index = entry.index;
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
    if (!nav || nav.pending) return;
    const entry = marker();
    const frame = { windows, activeWindowId, project };
    if (!nav.frames.length || entry?.session !== nav.session) {
      // Reload, reset or mode change. Unwind only our own same-URL entries
      // before recording a fresh launch (including a shared project link).
      if (entry?.index) {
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
      write(nav.session, 0, nav.frames[0]);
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
        nav.frames[to].activeWindowId === id &&
        (leaving || nav.frames[to].project)
      )
        to--;
      // A handoff replaces Profile in place. Only consume its entry when
      // the destination is already the screen directly underneath it.
      if (
        leaving &&
        id === "profile" &&
        (activeWindowId === "projects" || activeWindowId === "contact") &&
        (nav.frames[to].activeWindowId !== activeWindowId ||
          nav.frames[to].project !== project)
      ) {
        nav.frames[nav.index] = frame;
        write(nav.session, nav.index, frame, true);
        return;
      }
      if (leaving || nav.frames[to].activeWindowId === id) {
        nav.frames[to] = frame;
        nav.pending = true;
        history.go(to - nav.index);
        return;
      }
    }
    nav.frames.splice(++nav.index, Infinity, frame);
    write(nav.session, nav.index, frame);
  }, [activeWindowId, windows, project, desktop, mode, revision]);
}
