import { useEffect, useRef, useState } from "react";
import { appRegistry } from "./apps/app-registry";
import { appTitle, surfacesIn } from "./apps/registry";
import { getLiveProjects } from "@/features/live/live-projects";
import {
  MISSING_PROJECT,
  sharedProject,
} from "@/features/projects/project-link";
import { getProject, getProjects } from "@/data/registry/store";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore as store } from "@/state/use-observatory-store";
import { useIsDesktop } from "./window-manager";
import type { ShellWindow } from "./types";

type Frame = {
  windows: ShellWindow[];
  activeWindowId: string | null;
  project: string | null;
  scrollTop?: number;
  focus?: HTMLElement | null;
};

function capture(frame: Frame) {
  const id = frame.activeWindowId;
  if (!id) return;
  const windowElement = [
    ...document.querySelectorAll<HTMLElement>("[data-window]"),
  ].find((element) => element.dataset.window === id);
  const scroll = windowElement?.querySelector<HTMLElement>(
    "[data-window-scroll-owner]",
  );
  if (scroll) frame.scrollTop = scroll.scrollTop;
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && windowElement?.contains(focused))
    frame.focus = focused;
}

function restoreContext(frame: Frame) {
  requestAnimationFrame(() => {
    const id = frame.activeWindowId;
    const windowElement = [
      ...document.querySelectorAll<HTMLElement>("[data-window]"),
    ].find((element) => element.dataset.window === id);
    const scroll = windowElement?.querySelector<HTMLElement>(
      "[data-window-scroll-owner]",
    );
    if (scroll && frame.scrollTop !== undefined)
      scroll.scrollTop = frame.scrollTop;
    if (frame.focus?.isConnected) frame.focus.focus({ preventScroll: true });
    else if (!windowElement?.contains(document.activeElement))
      windowElement?.focus({ preventScroll: true });
  });
}

const key = "observatoryWindow";
const seenDocuments = new WeakSet<Document>();
type Marker = {
  version: 2;
  session: string;
  index: number;
  id: string | null;
  project: string | null;
  mode: ObservatoryMode;
  url: string;
};

function destinationKey() {
  return location.pathname + "?" + (sharedProject(location.search) ?? "");
}

function marker(): Marker | undefined {
  const entry = history.state?.[key];
  if (
    entry?.version === 2 &&
    entry?.url === destinationKey() &&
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
    url: destinationKey(),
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
    entry.id === "projects" &&
    entry.project &&
    (entry.project === MISSING_PROJECT || getProject(entry.project))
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
  const projectRef = useRef(project);
  projectRef.current = project;
  const stack = useRef<{
    mode: ObservatoryMode;
    session: string;
    frames: Frame[];
    index: number;
    pending: boolean;
    collapse: { kind: "close" | "list"; id: string; frame: Frame } | null;
  } | null>(null);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    if (desktop || !mode) return;
    const current = marker();
    // The desktop layout pauses compact navigation. Keep its session and
    // earlier frames so returning to a narrow viewport retains Back/Forward.
    const preserved = stack.current?.mode === mode ? stack.current : null;
    const canRestore = !seenDocuments.has(document);
    seenDocuments.add(document);
    // A browser reload creates a new document. Re-mounting this shell within
    // the same document (including a mode change) must not replay old state.
    if (current && !canRestore && !preserved)
      history.replaceState({ ...history.state, [key]: undefined }, "");
    const saved = canRestore ? current : undefined;
    const nav: NonNullable<typeof stack.current> = preserved ?? {
      mode,
      session:
        saved?.mode === mode
          ? saved.session
          : crypto.getRandomValues(new Uint32Array(4)).join("-"),
      frames: [],
      index: saved?.mode === mode ? saved.index : 0,
      pending: false,
      collapse: null,
    };
    stack.current = nav;
    if (preserved) {
      // Desktop may have changed the foreground window. The current entry
      // reflects what is actually visible; older compact entries stay intact.
      const state = store.getState();
      const frame = {
        windows: state.windows,
        activeWindowId: state.activeWindowId,
        project: projectRef.current,
      };
      nav.frames[nav.index] = frame;
      nav.pending = true;
      write(nav.session, nav.index, frame, mode, true);
      queueMicrotask(() => {
        nav.pending = false;
        refresh((n) => n + 1);
      });
    } else if (saved?.session === nav.session && saved.mode === mode) {
      const restored = frameFromMarker(saved, mode);
      if (restored) {
        nav.frames[saved.index] = restored;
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
      // Sheet traversal leaves the underlying screen and its focus intact.
      if (!collapse && entry.index === nav.index) return;
      let frame = nav.frames[entry.index] ?? frameFromMarker(entry, mode);
      if (!frame) return;
      if (collapse?.kind === "close")
        frame = { ...frame, project: collapse.frame.project };
      if (collapse?.kind === "list") frame = collapse.frame;
      nav.frames[entry.index] = frame;
      nav.index = entry.index;
      if (
        frame.activeWindowId !== entry.id ||
        (frame.activeWindowId === "projects" ? frame.project : null) !==
          entry.project
      )
        write(nav.session, nav.index, frame, mode, true);
      select(frame.project);
      store.setState({
        windows: frame.windows,
        activeWindowId: frame.activeWindowId,
      });
      restoreContext(frame);
    }
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
    };
  }, [desktop, mode, select]);

  useEffect(() => {
    const nav = stack.current;
    if (!nav || nav.pending || !mode) return;
    const entry = marker();
    const frame = { windows, activeWindowId, project };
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
    capture(previous);
    const id = previous.activeWindowId;
    if (
      id &&
      windows.some(
        (window) => window.id === id && window.isOpen && window.isMinimized,
      )
    ) {
      nav.frames[nav.index] = frame;
      write(nav.session, nav.index, frame, mode, true);
      return;
    }
    const sameApp = id === activeWindowId;
    if (sameApp && (id !== "projects" || previous.project === project)) {
      nav.frames[nav.index] = frame;
      return;
    }

    // A close/minimize consumes all adjacent detail entries for that app.
    // Going to the Projects list from a detail consumes just its detail trail.
    const leaving = id && !windows.some((w) => w.id === id && w.isOpen);
    const list = sameApp && id === "projects" && !project;
    if (nav.index && (leaving || list)) {
      const to = nav.index - 1;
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
      // Walk owned entries one at a time, replacing each with the state the
      // visitor requested. Skipping several entries would leave stale detail
      // markers that could reopen after a later reload or Forward.
      write(nav.session, nav.index, frame, mode, true);
      nav.frames[nav.index] = frame;
      nav.collapse = { kind: leaving ? "close" : "list", id, frame };
      nav.pending = true;
      history.go(-1);
      return;
    }
    nav.frames.splice(++nav.index, Infinity, frame);
    write(nav.session, nav.index, frame, mode);
  }, [activeWindowId, windows, project, desktop, mode, revision]);
}
