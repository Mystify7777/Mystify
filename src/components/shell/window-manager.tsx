"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { effectiveMode } from "@/components/shell/apps/registry";
import type { ShellWindow, WindowId } from "@/components/shell/types";
import {
  clampRect,
  defaultRect,
  KEY_STEP,
  moveRect,
  resizeRect,
  snapRegionAtPoint,
  snapRegionRect,
  snapToEdges,
  type Rect,
  type ResizeEdge,
  type SnapRegion,
  type Size,
} from "@/components/shell/window-geometry";
import { useChaosOff } from "@/components/shell/chaos";
import {
  setWindowFilling,
  useCanAutoHide,
  useChromeAutoHides,
} from "@/components/shell/chrome-visibility";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface WindowManagerProps extends PropsWithChildren {
  windowId: WindowId;
  /** Extra title-bar controls, placed before Minimize. */
  actions?: ReactNode;
  /** No content padding, for a window that is one full-bleed surface. */
  flush?: boolean;
}

/**
 * Below this width windows are a single centred sheet: no drag or resize.
 * A 768px tablet in portrait is still a small screen. Floating windows there
 * are about 540px wide, leave most of the screen empty, and ask for dragging
 * and resizing by touch.
 */
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia?.(DESKTOP_QUERY);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

export function useIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia?.(DESKTOP_QUERY).matches ?? false,
    () => false,
  );
}

const CONTROL =
  "flex h-11 w-11 shrink-0 sm:h-7 sm:w-7 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 items-center justify-center rounded hover:bg-white/10 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1";

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

const RESIZE_HANDLES: readonly {
  edge: ResizeEdge;
  name: string;
  placement: string;
}[] = [
  {
    edge: "se",
    name: "bottom-right corner",
    placement:
      "bottom-0 right-0 h-5 w-5 [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:w-9 cursor-se-resize rounded-tl",
  },
  {
    edge: "n",
    name: "top edge",
    placement:
      "top-0 left-3 right-3 h-1.5 [@media(pointer:coarse)]:h-2.5 cursor-n-resize",
  },
  {
    edge: "s",
    name: "bottom edge",
    placement:
      "bottom-0 left-3 right-5 h-1.5 [@media(pointer:coarse)]:h-2.5 cursor-s-resize",
  },
  {
    edge: "w",
    name: "left edge",
    placement:
      "left-0 top-3 bottom-3 w-1.5 [@media(pointer:coarse)]:w-2.5 cursor-w-resize",
  },
  {
    edge: "e",
    name: "right edge",
    placement:
      "right-0 top-3 bottom-5 w-1.5 [@media(pointer:coarse)]:w-2.5 cursor-e-resize",
  },
  {
    edge: "nw",
    name: "top-left corner",
    placement:
      "top-0 left-0 h-3 w-3 [@media(pointer:coarse)]:h-5 [@media(pointer:coarse)]:w-5 cursor-nw-resize",
  },
  {
    edge: "ne",
    name: "top-right corner",
    placement:
      "top-0 right-0 h-3 w-3 [@media(pointer:coarse)]:h-5 [@media(pointer:coarse)]:w-5 cursor-ne-resize",
  },
  {
    edge: "sw",
    name: "bottom-left corner",
    placement:
      "bottom-0 left-0 h-3 w-3 [@media(pointer:coarse)]:h-5 [@media(pointer:coarse)]:w-5 cursor-sw-resize",
  },
];

const SNAP_REGIONS: readonly { region: SnapRegion; label: string }[] = [
  { region: "left", label: "Left half" },
  { region: "right", label: "Right half" },
  { region: "top-left", label: "Top left" },
  { region: "top-right", label: "Top right" },
  { region: "bottom-left", label: "Bottom left" },
  { region: "bottom-right", label: "Bottom right" },
];

// Once a window leaves the screen, hand focus to the next one, or back to the
// desktop. Deferred so a caller that restores focus itself goes first.
function recoverFocus() {
  window.setTimeout(() => {
    const focused = document.activeElement;
    if (focused && focused !== document.body && !focused.closest("[hidden]"))
      return;
    const next = useObservatoryStore.getState().activeWindowId;
    document
      .querySelector<HTMLElement>(
        next ? `[data-window="${next}"]` : "[data-shell-surface]",
      )
      ?.focus({ preventScroll: true });
  }, 0);
}

export function WindowManager({
  children,
  windowId,
  actions,
  flush,
}: WindowManagerProps) {
  const item = useObservatoryStore((state) =>
    state.windows.find((entry) => entry.id === windowId),
  );
  const hidden = useChaosOff("windows");
  // Geometry lives in the frame, so closing a window forgets it and nothing is
  // persisted. Minimizing keeps the frame mounted, so content keeps its state.
  // Chaos hides windows without closing them, so only the frame state is lost.
  // A suspended window stays mounted but out of sight, so its content and its
  // place on screen are still there when the mode that offers it returns.
  return (item?.isOpen || item?.isSuspended) && !hidden ? (
    <Frame item={item} actions={actions} flush={flush}>
      {children}
    </Frame>
  ) : null;
}

function Frame({
  item,
  children,
  actions,
  flush,
}: PropsWithChildren<{
  item: ShellWindow;
  actions?: ReactNode;
  flush?: boolean;
}>) {
  const mode = useObservatoryStore((state) => state.mode);
  const windows = useObservatoryStore((state) => state.windows);
  const activeId = useObservatoryStore((state) => state.activeWindowId);
  const active = activeId === item.id;
  const focusWindow = useObservatoryStore((state) => state.focusWindow);
  const minimizeWindow = useObservatoryStore((state) => state.minimizeWindow);
  const closeWindow = useObservatoryStore((state) => state.closeWindow);

  const desktop = useIsDesktop();
  const showTitle =
    desktop ||
    (typeof window !== "undefined" && typeof window.matchMedia !== "function");
  // Recruiter uses fixed layouts; Explorer and Engineer float freely.
  const floating = desktop && effectiveMode(mode) !== "recruiter";
  const visible = windows.filter(
    (entry) => entry.isOpen && !entry.isMinimized && !entry.isSuspended,
  );
  const compactTop =
    visible.find((entry) => entry.id === activeId) ??
    visible.reduce<ShellWindow | undefined>(
      (top, entry) => (!top || entry.zIndex > top.zIndex ? entry : top),
      undefined,
    );
  const shown =
    item.isOpen &&
    !item.isMinimized &&
    !item.isSuspended &&
    (desktop || compactTop?.id === item.id);
  const spaceRef = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState<Size | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [maximized, setMaximized] = useState(false);
  const [fillRestore, setFillRestore] = useState<Rect | null>(null);
  const [fillAdjusted, setFillAdjusted] = useState(false);
  const [snapPreview, setSnapPreview] = useState<Rect | null>(null);
  const [snapMenuOpen, setSnapMenuOpen] = useState(false);
  const snapMenuId = useId();
  const snapButtonRef = useRef<HTMLButtonElement>(null);
  const windowRef = useRef<HTMLElement>(null);
  const maximizeRef = useRef<HTMLButtonElement>(null);
  const wasShown = useRef(shown);
  const canAutoHide = useCanAutoHide();
  const chromeHidden = useChromeAutoHides();

  // Opening a window is the visitor's own act, and for a screen reader it is
  // the only sign that anything happened. Focus goes into it, unless they are
  // typing in a field elsewhere (the Terminal), which keeps it. A window brought
  // back after a mode switch is not shown yet and does not take focus.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const focused = document.activeElement;
      const typing =
        focused instanceof HTMLElement &&
        (focused.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(focused.tagName)) &&
        // The palette's own field is closing, not a place to stay.
        !focused.closest('[role="dialog"]');
      if (typing || !shown) return;
      windowRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(timer);
    // On mount only: this is "the window opened", not "the window changed".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const previouslyShown = wasShown.current;
    wasShown.current = shown;
    if (!desktop && shown && !previouslyShown) {
      windowRef.current?.focus({ preventScroll: true });
    }
  }, [desktop, shown]);
  const drag = useRef<{
    x: number;
    y: number;
    from: Rect;
    moved: boolean;
  } | null>(null);

  useLayoutEffect(() => {
    if (!floating || !shown) return;
    const measure = () => {
      const box = spaceRef.current?.getBoundingClientRect();
      const width = box?.width || window.innerWidth;
      const height =
        box?.height ||
        (chromeHidden ? window.innerHeight : window.innerHeight - 168);
      setSpace((current) =>
        current && current.width === width && current.height === height
          ? current
          : { width, height },
      );
    };
    measure();
    window.addEventListener("resize", measure);
    // The space also changes with no resize: the status bar and dock leaving
    // or returning (auto-hide) gives windows the screen back, or takes it.
    const watch =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    if (spaceRef.current) watch?.observe(spaceRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      watch?.disconnect();
    };
  }, [floating, shown, chromeHidden]);

  // Remember the floating state across perspectives, but only an eligible
  // floating frame can request the extra workspace.
  const filling = floating && (maximized || fillRestore !== null);
  useEffect(() => {
    if (!filling || !shown) return;
    setWindowFilling(item.id, true);
    return () => setWindowFilling(item.id, false);
  }, [filling, shown, item.id]);
  // Edge to edge as soon as it is maximized, before the chrome has finished
  // leaving, so there is no frame with a margin in it.
  const bare = chromeHidden || (floating && maximized && shown && canAutoHide);

  useEffect(() => {
    if (!space) return;
    setRect((current) => {
      if (fillRestore && !fillAdjusted) return { x: 0, y: 0, ...space };
      if (current) return clampRect(current, space);
      const index = useObservatoryStore
        .getState()
        .windows.findIndex((entry) => entry.id === item.id);
      return defaultRect(space, Math.max(index, 0));
    });
  }, [space, item.id, fillRestore, fillAdjusted]);

  // Stack by focus order, in a small range that stays under the status bar
  // and dock however often focus changes.
  const zIndex =
    10 + windows.filter((entry) => entry.zIndex < item.zIndex).length;

  const split = desktop && !floating && visible.length > 1;
  const primary = visible[0]?.id === item.id;

  const nudge = (
    event: React.KeyboardEvent,
    change: typeof moveRect | typeof resizeRect,
  ) => {
    const step = ARROWS[event.key];
    if (!step || !space) return;
    event.preventDefault();
    if (fillRestore) setFillAdjusted(true);
    setRect((current) => current && change(current, ...step, space));
  };

  const tileAtPointer = (event: React.PointerEvent) => {
    if (!space) return null;
    const bounds = spaceRef.current?.getBoundingClientRect();
    const region = snapRegionAtPoint(
      event.clientX - (bounds?.left ?? 0),
      event.clientY - (bounds?.top ?? 0),
      space,
    );
    return region ? snapRegionRect(region, space) : null;
  };

  const dragProps = (
    change: typeof moveRect | typeof resizeRect,
    snapOnRelease = false,
  ) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !rect) return;
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        from: rect,
        moved: false,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent) => {
      const start = drag.current;
      if (!start || !space) return;
      start.moved = true;
      if (fillRestore) setFillAdjusted(true);
      setRect(
        change(
          start.from,
          event.clientX - start.x,
          event.clientY - start.y,
          space,
        ),
      );
      if (snapOnRelease) setSnapPreview(tileAtPointer(event));
    },
    onPointerUp: (event: React.PointerEvent) => {
      const finished = drag.current;
      drag.current = null;
      setSnapPreview(null);
      // Snap to an edge on release, and only after a real drag: a plain click
      // on the title bar must not move the window.
      if (snapOnRelease && finished?.moved && space) {
        const tile = tileAtPointer(event);
        setRect((current) => tile ?? (current && snapToEdges(current, space)));
      }
    },
    onPointerCancel: () => {
      drag.current = null;
      setSnapPreview(null);
    },
  });

  const movable = floating && !maximized;
  const placed = movable && rect;
  useEffect(() => {
    if (!movable || !shown) {
      setSnapMenuOpen(false);
      setSnapPreview(null);
    }
  }, [movable, shown]);
  const toggleMaximized = () => setMaximized((value) => !value);
  const toggleFromTitle = () => {
    maximizeRef.current?.focus({ preventScroll: true });
    toggleMaximized();
  };
  const toggleFill = () => {
    if (!rect || !space) return;
    if (fillRestore) {
      setRect(clampRect(fillRestore, space));
      setFillRestore(null);
    } else {
      setFillRestore(rect);
      setFillAdjusted(false);
      setRect({ x: 0, y: 0, ...space });
    }
  };
  const snapTo = (region: SnapRegion) => {
    if (!space) return;
    const tile = snapRegionRect(region, space);
    if (!tile) return;
    if (fillRestore) setFillAdjusted(true);
    setRect(tile);
    setSnapMenuOpen(false);
    snapButtonRef.current?.focus({ preventScroll: true });
  };

  return (
    // Fixed between the status bar and the dock, so the title bar and its
    // controls stay on screen, or the whole screen while the chrome is out of
    // the way (--window-top and --window-bottom, set in globals.css). Content
    // scrolls inside the window.
    <div
      ref={spaceRef}
      data-window-layer=""
      hidden={!shown}
      className={`pointer-events-none fixed inset-x-0 bottom-[var(--window-bottom,var(--shell-bottom,5rem))] top-[var(--window-top,2.5rem)] ${
        !shown
          ? ""
          : floating
            ? "block"
            : split
              ? `flex px-2 ${primary ? "justify-start" : "justify-end"}`
              : "flex items-center justify-center"
      }`}
      style={{ zIndex }}
    >
      {movable && snapPreview ? (
        <div
          aria-hidden="true"
          data-snap-preview
          className="pointer-events-none absolute z-20 rounded-lg border-2 border-observatory-cyan/70 bg-observatory-cyan/15"
          style={{
            left: snapPreview.x,
            top: snapPreview.y,
            width: snapPreview.width,
            height: snapPreview.height,
          }}
        />
      ) : null}
      <section
        ref={windowRef}
        aria-label={item.title}
        data-window={item.id}
        data-active={active || undefined}
        data-workspace-filled={floating && fillRestore ? "true" : undefined}
        data-layout={
          floating
            ? maximized
              ? "maximized"
              : "floating"
            : split
              ? primary
                ? "primary"
                : "secondary"
              : "single"
        }
        tabIndex={-1}
        className={`pointer-events-auto flex max-h-full flex-col overflow-hidden bg-observatory-panel ${desktop ? "rounded-lg border shadow-2xl" : "rounded-none border-0"} ${
          active ? "border-white/30" : "border-white/10"
        } ${
          floating
            ? maximized
              ? bare
                ? "absolute inset-0 rounded-none"
                : "absolute inset-x-2 inset-y-0"
              : "absolute"
            : split
              ? primary
                ? "h-full w-[calc(70%-0.25rem)]"
                : "h-full w-[calc(30%-0.25rem)]"
              : desktop
                ? "h-full w-full max-w-7xl"
                : "h-full w-full"
        }`}
        style={
          placed
            ? {
                left: rect.x,
                top: rect.y,
                width: rect.width,
                height: rect.height,
              }
            : undefined
        }
        onPointerDown={() => focusWindow(item.id)}
        onFocus={() => focusWindow(item.id)}
      >
        {showTitle ? (
          <div className="flex h-11 sm:h-9 [@media(pointer:coarse)]:h-11 shrink-0 items-center justify-between gap-2 border-b border-white/10 pl-3 pr-1 font-mono text-[11px] text-observatory-muted">
            {movable ? (
              <button
                type="button"
                data-window-title
                aria-label={`Move ${item.title} (drag, or use the arrow keys)`}
                className="h-full min-w-0 flex-1 cursor-move touch-none truncate text-left focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1"
                onKeyDown={(event) => nudge(event, moveRect)}
                onDoubleClick={toggleFromTitle}
                {...dragProps(moveRect, true)}
              >
                {item.title}
              </button>
            ) : (
              <span
                data-window-title
                className="flex h-full min-w-0 flex-1 items-center truncate"
                onDoubleClick={floating ? toggleFromTitle : undefined}
              >
                {item.title}
              </span>
            )}
            <div className="flex shrink-0 items-center">
              {actions}
              {movable && space ? (
                <div
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget))
                      setSnapMenuOpen(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && snapMenuOpen) {
                      event.stopPropagation();
                      setSnapMenuOpen(false);
                      snapButtonRef.current?.focus();
                    }
                  }}
                >
                  <button
                    ref={snapButtonRef}
                    type="button"
                    className={CONTROL}
                    aria-label={`Snap ${item.title}`}
                    title="Snap to a half or quadrant"
                    aria-expanded={snapMenuOpen}
                    aria-controls={snapMenuId}
                    onClick={() => setSnapMenuOpen((open) => !open)}
                  >
                    <span aria-hidden="true">▥</span>
                  </button>
                  <div
                    id={snapMenuId}
                    hidden={!snapMenuOpen}
                    className="absolute right-2 top-9 [@media(pointer:coarse)]:top-11 z-30 w-52 max-w-[calc(100%-1rem)] rounded-lg border border-white/20 bg-observatory-elevated p-2 shadow-xl"
                  >
                    <div
                      role="group"
                      aria-label="Window snap positions"
                      className="grid grid-cols-2 gap-1"
                    >
                      {SNAP_REGIONS.map(({ region, label }) => (
                        <button
                          type="button"
                          key={region}
                          disabled={!snapRegionRect(region, space)}
                          className="min-h-9 rounded border border-white/10 px-2 text-xs text-observatory-ink hover:bg-white/10 focus-visible:outline disabled:opacity-40"
                          onClick={() => snapTo(region)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
              {movable ? (
                <button
                  type="button"
                  className={CONTROL}
                  aria-label={`${fillRestore ? "Restore workspace size of" : "Fill Workspace with"} ${item.title}`}
                  title={
                    fillRestore
                      ? "Restore size before filling the workspace"
                      : "Fill Workspace (keep move and resize controls)"
                  }
                  onClick={toggleFill}
                >
                  <span aria-hidden="true">{fillRestore ? "↙" : "⛶"}</span>
                </button>
              ) : null}
              <button
                type="button"
                className={CONTROL}
                aria-label={`Minimize ${item.title}`}
                onClick={() => {
                  minimizeWindow(item.id);
                  recoverFocus();
                }}
              >
                —
              </button>
              {floating ? (
                <button
                  ref={maximizeRef}
                  type="button"
                  className={CONTROL}
                  aria-label={`${maximized ? "Restore size of" : "Maximize"} ${item.title}`}
                  title={
                    maximized || !canAutoHide
                      ? undefined
                      : "Maximize. The status bar and dock slide away; rest at the top or bottom edge to bring them back."
                  }
                  onClick={toggleMaximized}
                >
                  {maximized ? "❐" : "□"}
                </button>
              ) : null}
              <button
                type="button"
                className={CONTROL}
                aria-label={`Close ${item.title}`}
                onClick={() => {
                  closeWindow(item.id);
                  recoverFocus();
                }}
              >
                ×
              </button>
            </div>
          </div>
        ) : null}
        <div
          data-window-scroll-owner
          className={`flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain ${flush ? "" : "p-4"}`}
        >
          {children}
        </div>
        {movable &&
          RESIZE_HANDLES.map(({ edge, name, placement }) => {
            const resize = (
              start: Rect,
              dx: number,
              dy: number,
              bounds: Size,
            ) => resizeRect(start, dx, dy, bounds, edge);
            return (
              <button
                key={edge}
                type="button"
                aria-label={
                  edge === "se"
                    ? `Resize ${item.title} (drag, or use the arrow keys)`
                    : `Resize ${name} of ${item.title} (drag, or use the arrow keys)`
                }
                data-resize-edge={edge}
                className={`absolute z-10 touch-none text-observatory-muted focus-visible:bg-white/15 focus-visible:outline focus-visible:outline-1 ${placement}`}
                onKeyDown={(event) => nudge(event, resize)}
                {...dragProps(resize)}
              >
                {edge === "se" ? <span aria-hidden="true">◢</span> : null}
              </button>
            );
          })}
      </section>
    </div>
  );
}
