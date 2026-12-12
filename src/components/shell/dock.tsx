"use client";

import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { Icon, type IconName } from "@/components/shell/icons";
import type { WindowId } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface DockProps {
  /** Pinned Projects entry. It stands in for that window's own dock button. */
  projects?: { windowId: WindowId; onOpen: () => void };
  /** Pinned registry apps. Each stands in for that window's own dock button. */
  apps?: readonly { windowId: WindowId; title: string; onOpen: () => void }[];
  /** Shows the Engine Room surface. It opens only in Engineer mode. */
  onOpenEngineRoom?: () => void;
  onOpenPalette?: () => void;
}

const BUTTON =
  "relative flex min-h-12 min-w-14 shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 pb-1.5 font-mono text-[10px] transition duration-observatory motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2";
const IDLE = "text-observatory-ink/70 hover:bg-white/5";
const ACTIVE = "bg-white/10 shadow-[inset_0_0_14px_-6px_currentColor]";
// Dimmed but still legible, at every width.
const BLOCKED = "text-observatory-muted/70 hover:bg-white/5";

// Written out in full so Tailwind can see every class.
const ACCENT: Record<
  ObservatoryMode,
  { text: string; hover: string; solid: string }
> = {
  recruiter: {
    text: "text-observatory-amber",
    hover:
      "hover:text-observatory-amber focus-visible:text-observatory-amber focus-visible:outline-observatory-amber",
    solid: "bg-observatory-amber",
  },
  explorer: {
    text: "text-observatory-violet",
    hover:
      "hover:text-observatory-violet focus-visible:text-observatory-violet focus-visible:outline-observatory-violet",
    solid: "bg-observatory-violet",
  },
  engineer: {
    text: "text-observatory-cyan",
    hover:
      "hover:text-observatory-cyan focus-visible:text-observatory-cyan focus-visible:outline-observatory-cyan",
    solid: "bg-observatory-cyan",
  },
};

// In the locked design but not built. Listed so the gap is visible, never
// presented as working.
const NOT_BUILT = [
  { id: "terminal", title: "Terminal" },
  { id: "assistant", title: "Assistant" },
  { id: "trash", title: "Trash" },
] as const;

export const ICON_FOR: Record<string, IconName> = {
  "engine-room": "engine",
  discover: "search",
  projects: "projects",
  profile: "profile",
  lab: "lab",
  certifications: "credentials",
  terminal: "terminal",
};

// Dock order from the wireframe.
const ORDER = [
  "profile",
  "projects",
  "discover",
  "engine-room",
  "terminal",
  "lab",
  "certifications",
  "assistant",
  "trash",
];

type Notice = "engine-room" | (typeof NOT_BUILT)[number]["title"];

// Built, but only for Engineer. Locked elsewhere, with a way to switch.
const ENGINEER_ONLY = new Set<Notice>(["engine-room", "Terminal"]);

const POPOVER_WIDTH = 288;
const EDGE = 8;

function Dot({ state }: { state: "active" | "open" | "none" }) {
  if (state === "none") return null;
  return (
    <span
      aria-hidden="true"
      data-dot={state}
      className={`absolute bottom-0.5 h-1 rounded-full bg-current ${state === "active" ? "w-3" : "w-1 opacity-60"}`}
    />
  );
}

export function Dock({
  projects,
  apps = [],
  onOpenEngineRoom,
  onOpenPalette,
}: DockProps) {
  const mode = useObservatoryStore((state) => state.mode);
  const setMode = useObservatoryStore((state) => state.setMode);
  const windows = useObservatoryStore((state) => state.windows);
  const activeWindowId = useObservatoryStore((state) => state.activeWindowId);
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const focusWindow = useObservatoryStore((state) => state.focusWindow);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const engineRef = useRef<HTMLButtonElement>(null);
  const [left, setLeft] = useState(EDGE);
  const id = useId();

  const dismiss = () => {
    setNotice(null);
    openerRef.current?.focus();
  };
  const explain = (next: Notice, opener: HTMLElement) => {
    openerRef.current = opener;
    setNotice(next);
  };

  useEffect(() => setNotice(null), [mode]);

  // Centre the notice over its launcher, kept inside the viewport.
  useLayoutEffect(() => {
    if (!notice) return;
    const place = () => {
      const rect = openerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(POPOVER_WIDTH, window.innerWidth - EDGE * 2);
      const centred = rect.left + rect.width / 2 - width / 2;
      setLeft(
        Math.max(EDGE, Math.min(centred, window.innerWidth - width - EDGE)),
      );
    };
    place();
    window.addEventListener("resize", place);
    // Capture, so scrolling the dock itself is seen too.
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [notice]);

  useEffect(() => {
    if (!notice) return;
    primaryRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setNotice(null);
      openerRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (noticeRef.current?.contains(target)) return;
      if (openerRef.current?.contains(target)) return;
      setNotice(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [notice]);

  const pinned = [
    ...(projects
      ? [
          {
            windowId: projects.windowId,
            title: "Projects",
            onOpen: projects.onOpen,
          },
        ]
      : []),
    ...apps,
  ];
  const pinnedIds = new Set<WindowId>(pinned.map((item) => item.windowId));
  const otherWindows = windows.filter(
    (window) => window.isOpen && !pinnedIds.has(window.id),
  );
  const hasLaunchers = pinned.length > 0 || Boolean(onOpenPalette);
  const anyWindowShowing = windows.some(
    (window) => window.isOpen && !window.isMinimized,
  );
  // No launchers exist before a mode, so the fallback is never seen on one.
  const accent = ACCENT[mode ?? "recruiter"];
  const look = (active: boolean) =>
    `${BUTTON} ${accent.hover} ${active ? `${ACTIVE} ${accent.text}` : IDLE}`;
  const describe = {
    active: `${id}-active`,
    open: `${id}-open`,
    restricted: `${id}-restricted`,
    terminalRestricted: `${id}-terminal-restricted`,
    unbuilt: `${id}-unbuilt`,
  };

  const stateOf = (windowId: WindowId) => {
    const open = windows.find((item) => item.id === windowId && item.isOpen);
    if (!open) return "none";
    return windowId === activeWindowId && !open.isMinimized ? "active" : "open";
  };

  const windowButton = (
    windowId: WindowId,
    title: string,
    icon: IconName,
    onOpen: () => void,
  ) => {
    const state = stateOf(windowId);
    return (
      <button
        key={windowId}
        type="button"
        data-state={state === "none" ? "idle" : state}
        aria-current={state === "active" ? "true" : undefined}
        aria-describedby={state === "none" ? undefined : describe[state]}
        className={look(state === "active")}
        onClick={() => {
          setNotice(null);
          onOpen();
        }}
      >
        <Icon name={icon} />
        {title}
        <Dot state={state} />
      </button>
    );
  };

  const entry = (entryId: string) => {
    const app = pinned.find((item) => item.windowId === entryId);
    if (app) {
      return windowButton(
        app.windowId,
        app.title,
        ICON_FOR[entryId] ?? "window",
        app.onOpen,
      );
    }
    if (!hasLaunchers || !mode) return null;
    if (entryId === "engine-room" && onOpenEngineRoom) {
      const available = mode === "engineer";
      const active = available && !anyWindowShowing;
      return (
        <button
          key={entryId}
          ref={engineRef}
          type="button"
          data-state={available ? (active ? "active" : "idle") : "restricted"}
          aria-current={active ? "true" : undefined}
          aria-disabled={available ? undefined : true}
          aria-haspopup={available ? undefined : "dialog"}
          aria-describedby={available ? undefined : describe.restricted}
          title={available ? undefined : "Available in Engineer mode"}
          className={
            available
              ? look(active)
              : `${BUTTON} ${BLOCKED} focus-visible:outline-current`
          }
          onClick={(event) => {
            if (!available) return explain("engine-room", event.currentTarget);
            setNotice(null);
            onOpenEngineRoom();
          }}
        >
          <Icon name="engine" />
          Engine Room
          {available ? null : (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 scale-75"
            >
              <Icon name="lock" />
            </span>
          )}
          <Dot state={active ? "active" : "none"} />
        </button>
      );
    }
    if (entryId === "terminal" && mode !== "engineer") {
      return (
        <button
          key={entryId}
          type="button"
          data-state="restricted"
          aria-disabled="true"
          aria-haspopup="dialog"
          aria-describedby={describe.terminalRestricted}
          title="Available in Explorer and Engineer modes"
          className={`${BUTTON} ${BLOCKED} focus-visible:outline-current`}
          onClick={(event) => explain("Terminal", event.currentTarget)}
        >
          <Icon name="terminal" />
          Terminal
          <span aria-hidden="true" className="absolute right-1 top-1 scale-75">
            <Icon name="lock" />
          </span>
        </button>
      );
    }
    const missing = NOT_BUILT.find((item) => item.id === entryId);
    if (!missing) return null;
    return (
      <button
        key={entryId}
        type="button"
        data-state="unavailable"
        aria-disabled="true"
        aria-haspopup="dialog"
        aria-describedby={describe.unbuilt}
        title="Not built yet"
        className={`${BUTTON} ${BLOCKED} border border-dashed border-white/10 focus-visible:outline-current`}
        onClick={(event) => explain(missing.title, event.currentTarget)}
      >
        <Icon name={missing.id} />
        {missing.title}
      </button>
    );
  };

  return (
    <>
      <div hidden>
        <span id={describe.active}>Active window</span>
        <span id={describe.open}>Open in the background</span>
        <span id={describe.restricted}>Available in Engineer mode</span>
        <span id={describe.terminalRestricted}>
          Available in Explorer and Engineer modes
        </span>
        <span id={describe.unbuilt}>Not built yet</span>
      </div>

      {notice ? (
        <div
          ref={noticeRef}
          role="dialog"
          aria-label="Not available here"
          style={{ left }}
          className="fixed bottom-[calc(var(--dock-offset,0.5rem)+4.5rem)] z-[1050] w-[min(18rem,calc(100vw-1rem))] space-y-3 rounded-xl border border-white/10 bg-observatory-elevated p-4 text-center text-xs shadow-2xl"
          onBlur={(event) => {
            const next = event.relatedTarget;
            if (!next || next === openerRef.current) return;
            if (!event.currentTarget.contains(next)) setNotice(null);
          }}
        >
          <p className={ENGINEER_ONLY.has(notice) ? "px-5" : undefined}>
            {ENGINEER_ONLY.has(notice)
              ? notice === "Terminal"
                ? `Terminal is available in ${MODE_GATEWAY_CONTENT.explorer.title} and ${MODE_GATEWAY_CONTENT.engineer.title} modes.`
                : `Engine Room is available in ${MODE_GATEWAY_CONTENT.engineer.title} mode.`
              : `${notice} isn't built yet.`}
          </p>
          {ENGINEER_ONLY.has(notice) ? (
            <div className="flex flex-col gap-2 font-mono">
              <button
                ref={primaryRef}
                type="button"
                className={`min-h-10 rounded-lg px-3 text-observatory-surface ${accent.solid}`}
                onClick={() => {
                  setMode("engineer");
                  setNotice(null);
                  (notice === "engine-room"
                    ? engineRef.current
                    : openerRef.current
                  )?.focus();
                }}
              >
                Switch Mode
              </button>
              <button
                type="button"
                className="min-h-10 rounded-lg border border-white/10 px-3 hover:bg-white/5"
                onClick={dismiss}
              >
                Maybe Later
              </button>
              <button
                type="button"
                aria-label="Dismiss"
                className="absolute right-1 top-0 h-8 w-8 rounded-lg text-base text-observatory-muted hover:bg-white/5"
                onClick={dismiss}
              >
                ×
              </button>
            </div>
          ) : (
            <button
              ref={primaryRef}
              type="button"
              className="min-h-10 rounded-lg border border-white/10 px-4 font-mono hover:bg-white/5"
              onClick={dismiss}
            >
              Close
            </button>
          )}
        </div>
      ) : null}

      <nav
        aria-label="Applications"
        className="fixed bottom-[var(--dock-offset,0.5rem)] left-1/2 z-[1000] flex w-max max-w-[calc(100vw-0.5rem)] -translate-x-1/2 gap-0.5 overflow-x-auto overscroll-x-contain rounded-2xl border border-white/10 bg-observatory-panel/90 p-1 shadow-2xl backdrop-blur sm:gap-1"
      >
        {ORDER.map(entry)}
        {pinned
          .filter((item) => !ORDER.includes(item.windowId))
          .map((item) => entry(item.windowId))}
        {!hasLaunchers && otherWindows.length === 0 ? (
          <span className="px-3 py-1 font-mono text-[11px] text-observatory-muted">
            no open windows
          </span>
        ) : (
          otherWindows.map((item) =>
            windowButton(item.id, item.title, "window", () => {
              if (item.isMinimized) restoreWindow(item.id);
              else focusWindow(item.id);
            }),
          )
        )}
        {onOpenPalette ? (
          <>
            <span
              aria-hidden="true"
              className="mx-0.5 w-px shrink-0 self-stretch bg-white/10"
            />
            <button
              type="button"
              aria-haspopup="dialog"
              className={look(false)}
              onClick={onOpenPalette}
            >
              <Icon name="grid" />
              Commands
            </button>
          </>
        ) : null}
      </nav>
    </>
  );
}
