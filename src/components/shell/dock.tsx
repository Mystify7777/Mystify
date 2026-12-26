"use client";

import React, {
  useMemo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  canReorderDock,
  loadDockOrder,
  moveDockItem,
  resolveDockOrder,
  saveDockOrder,
} from "@/components/shell/dock-order";
import {
  describeDockNotice,
  dockNotice,
} from "@/components/shell/notification-model";
import type { NotificationSeverity } from "@/components/shell/types";
import { arcRise } from "@/components/shell/dock-arc";
import { useDockReorder } from "@/components/shell/use-dock-reorder";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { Icon, type IconName } from "@/components/shell/icons";
import { DOCK_LIMIT, dockExtensionIds } from "@/components/shell/dock-layout";
import { TRASH_NAMES } from "@/features/trash/model";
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
  "group/dock relative flex [translate:0_calc(var(--arc-y,0px)*-1)] min-h-12 min-w-14 shrink-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl px-2 pb-1.5 pt-1 font-mono text-[10px] [transition-property:color,background-color,border-color,opacity,box-shadow,transform,translate,filter] duration-observatory motion-reduce:transition-none select-none [-webkit-touch-callout:none] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[rgb(var(--dock-accent))] focus-visible:shadow-[inset_0_0_12px_rgb(var(--dock-accent)/0.4)]";
// A quadratic curve is a parabola in x. Its peak is 4 units above its ends,
// which matches ARC_RISE in dock-arc.ts.
const EDGE_PATH = {
  arc: "M0 5 Q50 -3 100 5",
  flat: "M0 1 L100 1",
};
const IDLE = "text-observatory-ink/70";
// Dimmed but still legible, at every width.
const BLOCKED = "text-observatory-muted/70";
// Wireframe: dimmed items sit at 45% and come up to 65% on hover. Only the
// icon ring dims; the label keeps its contrast.
const DIM_RING =
  "opacity-45 group-hover/dock:opacity-65 group-focus-visible/dock:opacity-65";

// The icon sits in a ring. Hover lifts it a little and a press settles it
// back, which is the single bounce. Motion is gated on motion-safe.
const RING =
  "relative flex h-[34px] w-[34px] items-center justify-center rounded-full border bg-white/[0.03] transition duration-observatory motion-reduce:transition-none motion-safe:group-hover/dock:scale-[1.12] motion-safe:group-active/dock:scale-95 [&_svg]:h-5 [&_svg]:w-5";

// Written out in full so Tailwind can see every class. `rgb` is the mode
// colour as space-separated channels, for the edge light.
const ACCENT: Record<
  ObservatoryMode,
  {
    text: string;
    hover: string;
    solid: string;
    ring: string;
    ringActive: string;
    rgb: string;
  }
> = {
  recruiter: {
    text: "text-observatory-amber",
    hover: "hover:text-observatory-amber focus-visible:text-observatory-amber",
    solid: "bg-observatory-amber",
    ring: "border-white/10 group-hover/dock:border-observatory-amber/50 group-focus-visible/dock:border-observatory-amber/50",
    ringActive:
      "border-observatory-amber/60 bg-observatory-amber/10 shadow-[0_0_14px_-3px_rgba(201,146,74,0.7)]",
    rgb: "[--dock-accent:201_146_74]",
  },
  explorer: {
    text: "text-observatory-violet",
    hover:
      "hover:text-observatory-violet focus-visible:text-observatory-violet",
    solid: "bg-observatory-violet",
    ring: "border-white/10 group-hover/dock:border-observatory-violet/50 group-focus-visible/dock:border-observatory-violet/50",
    ringActive:
      "border-observatory-violet/60 bg-observatory-violet/10 shadow-[0_0_14px_-3px_rgba(155,127,212,0.7)]",
    rgb: "[--dock-accent:155_127_212]",
  },
  engineer: {
    text: "text-observatory-cyan",
    hover: "hover:text-observatory-cyan focus-visible:text-observatory-cyan",
    solid: "bg-observatory-cyan",
    ring: "border-white/10 group-hover/dock:border-observatory-cyan/50 group-focus-visible/dock:border-observatory-cyan/50",
    ringActive:
      "border-observatory-cyan/60 bg-observatory-cyan/10 shadow-[0_0_14px_-3px_rgba(0,212,255,0.7)]",
    rgb: "[--dock-accent:0_212_255]",
  },
};

export const ICON_FOR: Record<string, IconName> = {
  "engine-room": "engine",
  discover: "search",
  journey: "journey",
  "observatory-index": "map",
  projects: "projects",
  profile: "profile",
  lab: "lab",
  certifications: "credentials",
  terminal: "terminal",
  assistant: "assistant",
  trash: "trash",
};

// Dock order from the wireframe.
const ORDER = [
  "profile",
  "projects",
  "discover",
  "journey",
  "observatory-index",
  "engine-room",
  "terminal",
  "lab",
  "certifications",
  "assistant",
  "trash",
];

// Hover names. Only the name changes with the mode; no counts or statuses
// are shown, because the dock has no live data to back them. Trash's names come
// from the app itself (TRASH_NAMES), the same list its window title uses, so
// the dock and the window it opens cannot disagree.
const TIP_NAMES: Record<ObservatoryMode, Record<string, string>> = {
  recruiter: {
    profile: "About Me",
    projects: "My Work",
    certifications: "Credentials",
    assistant: "Get Help",
    trash: TRASH_NAMES.recruiter,
  },
  explorer: {
    profile: "Identity Archive",
    projects: "Project Archive",
    "engine-room": "Observatory Core",
    terminal: "Signal Interface",
    lab: "Experiment Lab",
    certifications: "Certification Log",
    assistant: "Observatory Guide",
    trash: TRASH_NAMES.explorer,
  },
  engineer: {
    certifications: "Certifications",
    assistant: "System Assistant",
    trash: TRASH_NAMES.engineer,
  },
};
// Hover delay per mode, in ms.
const TIP_DELAY: Record<ObservatoryMode, number> = {
  recruiter: 200,
  explorer: 200,
  engineer: 150,
};

const POPOVER_WIDTH = 288;
const EDGE = 8;

function Face({
  icon,
  ring,
  notice,
}: {
  icon: IconName;
  /** Ring colours for the current state. */
  ring: string;
  /** The most severe unread notice for this app, if any. */
  notice?: NotificationSeverity | null;
}) {
  return (
    <span aria-hidden="true" className={`${RING} ${ring}`}>
      <Icon name={icon} />
      {notice ? <NoticeDot severity={notice} /> : null}
    </span>
  );
}

// No red. Info is a quiet light dot, a warning is a solid dot in the mode
// colour, and an important notice is an amber dot with a ring that pulses for
// 1.2s every 12s (still, with reduced motion).
const NOTICE_DOT: Record<NotificationSeverity, string> = {
  info: "bg-white/60",
  warning:
    "bg-[rgb(var(--dock-accent))] shadow-[0_0_6px_rgb(var(--dock-accent)/0.8)]",
  important: "bg-observatory-amber shadow-[0_0_6px_rgba(201,146,74,0.9)]",
};

function NoticeDot({ severity }: { severity: NotificationSeverity }) {
  return (
    <span
      data-notice={severity}
      className={`absolute right-0 top-0.5 h-1.5 w-1.5 rounded-full ${NOTICE_DOT[severity]}`}
    >
      {severity === "important" ? (
        <span className="absolute -inset-px rounded-full border border-observatory-amber [animation:dock-notice-pulse_12s_ease-out_infinite] motion-reduce:scale-[2] motion-reduce:opacity-70 motion-reduce:[animation:none]" />
      ) : null}
    </span>
  );
}

function Dot({ state }: { state: "active" | "open" | "none" }) {
  if (state === "none") return null;
  return (
    <span
      aria-hidden="true"
      data-dot={state}
      className={`absolute bottom-0.5 rounded-full bg-current ${state === "active" ? "h-1.5 w-1.5 shadow-[0_0_6px_currentColor]" : "h-1 w-1 opacity-50"}`}
    />
  );
}

/** A soft fade on each edge of a scrolling dock that has more beyond it. */
function fadeEdges(more: { before: boolean; after: boolean }) {
  if (!more.before && !more.after) return undefined;
  const mask = `linear-gradient(90deg, transparent 0, #000 ${
    more.before ? 28 : 0
  }px, #000 calc(100% - ${more.after ? 28 : 0}px), transparent 100%)`;
  return { maskImage: mask, WebkitMaskImage: mask };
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
  const notifications = useObservatoryStore((state) => state.notifications);
  const markAppRead = useObservatoryStore(
    (state) => state.markAppNotificationsRead,
  );
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const focusWindow = useObservatoryStore((state) => state.focusWindow);
  const [notice, setNotice] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const engineRef = useRef<HTMLButtonElement>(null);
  const [left, setLeft] = useState(EDGE);
  const [tip, setTip] = useState<{
    text: string;
    left: number;
    bottom: number;
  } | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rippleRef = useRef<SVGSVGElement>(null);
  const rippleAnimation = useRef<Animation[]>([]);
  const rippleOrigin = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const stopRef = useRef<HTMLButtonElement | null>(null);
  // Screen-reader text for the mode-specific name, spoken on keyboard focus.
  const [announce, setAnnounce] = useState("");
  // Bumped when the visitor saves a new order, so it is read again.
  const [orderVersion, setOrderVersion] = useState(0);
  const [moved, setMoved] = useState("");
  const refocusId = useRef<string | null>(null);
  // A dock that scrolls (narrow screens) has no stable centre, so it is flat.
  const [arcFlat, setArcFlat] = useState(false);
  // Which edges of a scrolling dock have more beyond them, so the dock can say
  // so: a phone has room for about five of its apps.
  const [more, setMore] = useState({ before: false, after: false });
  const readMore = () => {
    const nav = navRef.current;
    if (!nav) return;
    const before = nav.scrollLeft > 1;
    const after = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
    setMore((current) =>
      current.before === before && current.after === after
        ? current
        : { before, after },
    );
  };

  // The Commands button sits outside the scrolling app buttons so it is always
  // on screen. It is still one of the dock's buttons for the keyboard.
  const paletteRef = useRef<HTMLButtonElement>(null);
  const navButtons = () =>
    Array.from(navRef.current?.querySelectorAll("button") ?? []);
  const dockButtons = () => [
    ...navButtons(),
    ...(paletteRef.current ? [paletteRef.current] : []),
  ];
  // The dock is one Tab stop; the arrow keys move within it. The stop is the
  // last focused button, or the first one.
  const applyStops = () => {
    const all = dockButtons();
    const stop =
      stopRef.current && all.includes(stopRef.current)
        ? stopRef.current
        : all[0];
    for (const button of all) button.tabIndex = button === stop ? 0 : -1;
  };
  useEffect(applyStops);

  // Opening an app is how its dock notices are read: when a window becomes
  // the one on screen, or when its dock icon is clicked (below). A notice that
  // arrives for an app that is already open is not read until then.
  const shownId =
    windows.find((item) => item.id === activeWindowId && !item.isMinimized)
      ?.id ?? null;
  useEffect(() => {
    if (shownId) markAppRead(shownId);
  }, [shownId, markAppRead]);
  const id = useId();

  const hideTip = () => {
    clearTimeout(tipTimer.current);
    setTip(null);
  };
  // One tooltip for the whole dock. It is fixed-positioned from the hovered
  // button, because the dock scrolls on narrow screens and would clip it.
  const showTip = (target: EventTarget, delay: number) => {
    clearTimeout(tipTimer.current);
    const el = (target as Element).closest?.<HTMLElement>("[data-tip]");
    if (!el) return setTip(null);
    tipTimer.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
      setTip({
        text: el.dataset.tip ?? "",
        left: Math.max(
          EDGE + 64,
          Math.min(rect.left + rect.width / 2, window.innerWidth - EDGE - 64),
        ),
        bottom: window.innerHeight - rect.top + 10,
      });
    }, delay);
  };
  useEffect(
    () => () => {
      clearTimeout(tipTimer.current);
      for (const animation of rippleAnimation.current) animation.cancel();
    },
    [],
  );

  // One pulse from an icon: it starts narrow and spreads both ways along the
  // dock edge, fading as it goes. Fired when the pointer or keyboard focus
  // arrives on a different icon, not on every move.
  const ripple = (button: HTMLElement | null) => {
    const pulse = rippleRef.current;
    if (!button || !pulse || button === rippleOrigin.current) return;
    rippleOrigin.current = button;
    if (typeof pulse.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const centre =
      button.offsetLeft +
      button.offsetWidth / 2 -
      (navRef.current?.scrollLeft ?? 0);
    // The mask is a soft spot centred on the icon. It starts narrow and
    // grows, so the lit part of the edge spreads both ways.
    const spot = (width: number) => ({
      maskSize: `${width}px 100%`,
      maskPosition: `${centre - width / 2}px 0`,
    });
    for (const animation of rippleAnimation.current) animation.cancel();
    rippleAnimation.current = [
      // Fast out with a long tail: an exponential falloff.
      pulse.animate([spot(38), spot(320)], {
        duration: 250,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      }),
      // A separate, slower fade, so the light is still visible while it
      // travels.
      pulse.animate(
        [{ opacity: 0.95 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }],
        { duration: 250, easing: "linear" },
      ),
    ];
  };

  const dismiss = () => {
    setNotice(false);
    openerRef.current?.focus();
  };
  const explainRestriction = (opener: HTMLElement) => {
    openerRef.current = opener;
    setNotice(true);
  };

  useEffect(() => setNotice(false), [mode]);
  useEffect(() => {
    clearTimeout(tipTimer.current);
    setTip(null);
  }, [mode, notice]);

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
      setNotice(false);
      openerRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (noticeRef.current?.contains(target)) return;
      if (openerRef.current?.contains(target)) return;
      setNotice(false);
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
    `${BUTTON} ${accent.hover} ${active ? accent.text : IDLE}`;
  const ringFor = (active: boolean) =>
    active ? accent.ringActive : accent.ring;
  const noticeOf = (appId: string) =>
    dockNotice(notifications, appId, Date.now());
  const tipName = (entryId: string, title: string) => {
    const name = (mode && TIP_NAMES[mode][entryId]) || title;
    const notice = noticeOf(entryId);
    return notice ? `${name} · ${describeDockNotice(notice)}` : name;
  };
  const describe = {
    active: `${id}-active`,
    open: `${id}-open`,
    restricted: `${id}-restricted`,
    reorder: `${id}-reorder`,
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
        data-tip={tipName(windowId, title)}
        aria-current={state === "active" ? "true" : undefined}
        aria-describedby={state === "none" ? undefined : describe[state]}
        className={look(state === "active")}
        onClick={() => {
          setNotice(false);
          markAppRead(windowId);
          onOpen();
        }}
      >
        <Face
          icon={icon}
          ring={ringFor(state === "active")}
          notice={noticeOf(windowId)?.severity}
        />
        {title}
        <Dot state={state} />
      </button>
    );
  };

  const buildEntry = (entryId: string) => {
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
          data-tip={
            available
              ? tipName("engine-room", "Engine Room")
              : `${tipName("engine-room", "Engine Room")} · Available in Engineer mode`
          }
          aria-current={active ? "true" : undefined}
          aria-disabled={available ? undefined : true}
          aria-haspopup={available ? undefined : "dialog"}
          aria-describedby={available ? undefined : describe.restricted}
          className={available ? look(active) : `${BUTTON} ${BLOCKED}`}
          onClick={(event) => {
            if (!available) return explainRestriction(event.currentTarget);
            setNotice(false);
            onOpenEngineRoom();
          }}
        >
          <Face
            icon="engine"
            ring={available ? ringFor(active) : `border-white/10 ${DIM_RING}`}
          />
          Engine Room
          {available ? null : (
            <span
              aria-hidden="true"
              className="absolute right-2 top-1 scale-75"
            >
              <Icon name="lock" />
            </span>
          )}
          <Dot state={active ? "active" : "none"} />
        </button>
      );
    }
    return null;
  };

  // Launchers the visitor may rearrange, in the default order. Trash stays
  // last, and open windows follow it.
  const reorderable = canReorderDock(mode);
  const launcherIds = [
    ...ORDER.filter((entryId) => entryId !== "trash"),
    ...pinned
      .map((item) => item.windowId as string)
      .filter((windowId) => !ORDER.includes(windowId)),
  ].filter((entryId) => buildEntry(entryId) !== null);
  const extensions = dockExtensionIds<string>([...launcherIds, "trash"]);
  const defaultIds = launcherIds.filter((id) => !extensions.includes(id));
  // Open windows without a launcher of their own share what room is left.
  const free =
    DOCK_LIMIT -
    defaultIds.length -
    (buildEntry("trash") ? 1 : 0) -
    (onOpenPalette ? 1 : 0);
  const unpinned = [
    ...windows.filter((w) => w.isOpen && extensions.includes(w.id)),
    ...otherWindows,
  ];
  const fits = unpinned.length <= free;
  const shown = fits ? unpinned : unpinned.slice(0, Math.max(0, free - 1));
  const hidden = unpinned.slice(shown.length);
  const [showHidden, setShowHidden] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const moreList = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!showHidden) return;
    if (!moreList.current) {
      setShowHidden(false);
      return;
    }
    moreList.current.querySelector("button")?.focus();
    const dismissOutside = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !moreList.current?.contains(target) &&
        !moreButton.current?.contains(target)
      )
        setShowHidden(false);
    };
    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [showHidden, hidden.length]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const saved = useMemo(() => loadDockOrder(mode), [mode, orderVersion]);
  const orderedIds = resolveDockOrder(defaultIds, reorderable ? saved : null);
  const orderedKey = orderedIds.join();

  const entry = (entryId: string) => {
    const node = buildEntry(entryId);
    return node
      ? React.cloneElement(node, {
          "data-reorder": entryId,
        } as Record<string, string>)
      : null;
  };

  const moveTo = (entryId: string, toIndex: number) => {
    if (!mode) return;
    saveDockOrder(mode, moveDockItem(orderedIds, entryId, toIndex));
    setOrderVersion((version) => version + 1);
  };
  // Lift every button onto the arc by its centre. All reads happen before any
  // write, so this costs one layout.
  const applyArc = () => {
    const nav = navRef.current;
    if (!nav) return;
    const buttons = navButtons();
    const span = nav.scrollWidth;
    const flat = span > nav.clientWidth + 1;
    const centres = buttons.map((b) => b.offsetLeft + b.offsetWidth / 2);
    buttons.forEach((button, index) => {
      const rise = flat ? 0 : arcRise(centres[index] ?? 0, span);
      button.style.setProperty("--arc-y", `${rise}px`);
    });
    setArcFlat(flat);
    readMore();
  };
  const reorder = useDockReorder({
    navRef,
    enabled: reorderable,
    onMove: moveTo,
    onGrab: hideTip,
    onSettle: applyArc,
  });
  const layoutKey = [
    mode,
    orderedKey,
    otherWindows.map((item) => item.id).join(),
    onOpenPalette ? "palette" : "",
  ].join("|");
  useLayoutEffect(applyArc, [layoutKey]);
  // The dock can change width without its items changing (window resize,
  // fonts loading). Re-lay the arc, at most once per frame.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === "undefined") return;
    let frame: number | undefined;
    const observer = new ResizeObserver(() => {
      if (frame !== undefined || reorder.isDragging()) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        applyArc();
      });
    });
    observer.observe(nav);
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After a keyboard move React reinserts the button, which drops focus.
  // Put it back and say where the item went.
  useLayoutEffect(() => {
    const entryId = refocusId.current;
    if (!entryId) return;
    refocusId.current = null;
    const button = navRef.current?.querySelector<HTMLElement>(
      `[data-reorder="${entryId}"]`,
    );
    if (!button) return;
    button.focus();
    setMoved(
      `${button.textContent} moved to position ${orderedIds.indexOf(entryId) + 1} of ${orderedIds.length}`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedKey]);

  const separator = (
    <span
      aria-hidden="true"
      className="mx-0.5 w-px shrink-0 self-stretch bg-white/10"
    />
  );

  return (
    <>
      <div hidden>
        <span id={describe.active}>Active window</span>
        <span id={describe.open}>Open in the background</span>
        <span id={describe.restricted}>Available in Engineer mode</span>
        <span id={describe.reorder}>
          Press Alt and the left or right arrow to rearrange. With a pointer,
          drag, or press and hold on a touch screen.
        </span>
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
            if (!event.currentTarget.contains(next)) setNotice(false);
          }}
        >
          <p className="px-5">
            Engine Room is available in {MODE_GATEWAY_CONTENT.engineer.title}{" "}
            mode.
          </p>
          <div className="flex flex-col gap-2 font-mono">
            <button
              ref={primaryRef}
              type="button"
              className={`min-h-10 rounded-lg px-3 text-observatory-surface ${accent.solid}`}
              onClick={() => {
                setMode("engineer");
                setNotice(false);
                engineRef.current?.focus();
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
        </div>
      ) : null}

      {showHidden && hidden.length > 0 ? (
        <ul
          ref={moreList}
          aria-label="More open windows"
          className="fixed bottom-[calc(var(--dock-offset,0.5rem)+4.5rem)] right-2 z-[1050] max-h-64 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-observatory-elevated p-2 text-xs shadow-2xl"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setShowHidden(false);
              moreButton.current?.focus();
            }
          }}
        >
          {hidden.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="min-h-10 w-full rounded-lg px-3 text-left hover:bg-white/5"
                onClick={() => {
                  setShowHidden(false);
                  if (item.isMinimized) restoreWindow(item.id);
                  else focusWindow(item.id);
                }}
              >
                {item.title}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {tip ? (
        <div
          aria-hidden="true"
          style={{ left: tip.left, bottom: tip.bottom }}
          className="pointer-events-none fixed z-[1060] max-w-[14rem] -translate-x-1/2 rounded-lg border border-white/10 bg-observatory-elevated px-2.5 py-1.5 text-center font-mono text-[11px] text-observatory-ink shadow-xl"
        >
          {tip.text}
        </div>
      ) : null}

      <div
        data-chrome-zone="bottom"
        data-dock=""
        className={`${accent.rgb} group fixed bottom-[var(--dock-offset,0.5rem)] left-1/2 z-[1000] flex w-max max-w-[calc(100vw-0.5rem)] -translate-x-1/2 rounded-2xl border border-white/[0.07] bg-gradient-to-b from-observatory-panel to-observatory-surface shadow-[0_14px_28px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.04)] after:pointer-events-none after:absolute after:inset-x-8 after:-bottom-2 after:-z-10 after:h-3 after:rounded-full after:bg-[rgb(var(--dock-accent)/0.14)] after:blur-xl after:content-['']`}
        onPointerOver={(event) => {
          if (event.pointerType === "mouse" && !reorder.isDragging()) {
            showTip(event.target, mode ? TIP_DELAY[mode] : 200);
            ripple((event.target as Element).closest("button"));
          }
        }}
        onPointerLeave={() => {
          hideTip();
          rippleOrigin.current = null;
        }}
        onClick={hideTip}
        onFocus={(event) => {
          const button = (event.target as Element).closest("button");
          if (!button) return;
          if (arcFlat && navRef.current?.contains(button)) {
            button.scrollIntoView?.({ block: "nearest", inline: "nearest" });
          }
          stopRef.current = button;
          applyStops();
          if (!button.matches(":focus-visible")) return;
          showTip(button, 0);
          if (!reorder.isDragging()) ripple(button);
          // Buttons that already describe themselves (locked) say
          // why in that description; only add a name they don't have.
          const text = button.dataset.tip ?? "";
          setAnnounce(
            button.hasAttribute("aria-describedby") ||
              text === button.textContent
              ? ""
              : text,
          );
        }}
        onBlur={() => {
          rippleOrigin.current = null;
          hideTip();
          setAnnounce("");
          setMoved("");
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            hideTip();
            setAnnounce("");
            return;
          }
          const entryId = (event.target as Element).closest<HTMLElement>(
            "[data-reorder]",
          )?.dataset.reorder;
          if (
            event.altKey &&
            reorderable &&
            entryId &&
            (event.key === "ArrowLeft" || event.key === "ArrowRight")
          ) {
            event.preventDefault();
            const at = orderedIds.indexOf(entryId);
            const to = at + (event.key === "ArrowRight" ? 1 : -1);
            if (to < 0 || to >= orderedIds.length) return;
            refocusId.current = entryId;
            moveTo(entryId, to);
            return;
          }
          const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
          if (!keys.includes(event.key)) return;
          const all = dockButtons();
          const from = all.indexOf(
            (event.target as Element).closest("button") as HTMLButtonElement,
          );
          if (from < 0) return;
          const last = all.length - 1;
          const to =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? last
                : (from + (event.key === "ArrowRight" ? 1 : -1) + all.length) %
                  all.length;
          event.preventDefault();
          all[to]?.focus();
        }}
      >
        {/* Floor reflection: a faint, fading echo of the dock in the gap below
            it. Its height is the free space (--dock-reflect), so it never
            reaches the log strip or the phone's home-indicator zone. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-full h-[var(--dock-reflect)] rounded-b-2xl bg-gradient-to-b from-[rgb(var(--dock-accent)/0.06)] to-transparent [-webkit-mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)] [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]"
        />
        {/* The lit top edge. It uses the same parabola as the icons, so they
            stay on it. Flat when the dock scrolls. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 w-full overflow-visible [-webkit-mask-image:linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)] [mask-image:linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)]"
        >
          <path
            d={EDGE_PATH[arcFlat ? "flat" : "arc"]}
            fill="none"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "rgb(var(--dock-accent) / 0.4)" }}
          />
        </svg>
        {/* The ripple: a pulse of light that spreads both ways along the
            edge from the hovered or focused icon. It is the edge path itself,
            revealed through a moving mask, so it stays on the curve. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-2 overflow-hidden rounded-t-2xl motion-reduce:hidden"
        >
          <svg
            ref={rippleRef}
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            className="absolute inset-x-0 top-0 h-1.5 w-full overflow-visible opacity-0 [-webkit-mask-image:radial-gradient(closest-side,#000,transparent)] [-webkit-mask-repeat:no-repeat] [mask-image:radial-gradient(closest-side,#000,transparent)] [mask-repeat:no-repeat]"
          >
            <path
              d={EDGE_PATH[arcFlat ? "flat" : "arc"]}
              fill="none"
              strokeWidth="4"
              vectorEffect="non-scaling-stroke"
              style={{ stroke: "rgb(var(--dock-accent) / 0.25)" }}
            />
            <path
              d={EDGE_PATH[arcFlat ? "flat" : "arc"]}
              fill="none"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              style={{ stroke: "rgb(var(--dock-accent) / 1)" }}
            />
          </svg>
        </div>
        <div role="status" className="sr-only">
          {moved || announce}
        </div>
        <div className="relative flex min-w-0">
          <nav
            ref={navRef}
            aria-label="Applications"
            aria-describedby={reorderable ? describe.reorder : undefined}
            {...reorder.handlers}
            onClickCapture={(event) => {
              if (reorder.shouldSuppressClick()) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            onContextMenu={(event) => {
              if (reorder.shouldSuppressClick()) event.preventDefault();
            }}
            className="flex min-w-0 gap-0.5 overflow-x-auto overscroll-x-contain rounded-2xl p-1 sm:gap-1"
            data-more={
              more.before && more.after
                ? "both"
                : more.after
                  ? "after"
                  : more.before
                    ? "before"
                    : undefined
            }
            style={{ ...fadeEdges(more), scrollPaddingInline: 28 }}
            onScroll={readMore}
          >
            {orderedIds.map((entryId) => entry(entryId))}
            {entry("trash") ? (
              <>
                {separator}
                {entry("trash")}
              </>
            ) : null}
            {!hasLaunchers && unpinned.length === 0 ? (
              <span className="px-3 py-1 font-mono text-[11px] text-observatory-muted">
                no open windows
              </span>
            ) : (
              shown.map((item) =>
                windowButton(item.id, item.title, "window", () => {
                  if (item.isMinimized) restoreWindow(item.id);
                  else focusWindow(item.id);
                }),
              )
            )}
            {hidden.length > 0 ? (
              <button
                type="button"
                ref={moreButton}
                aria-expanded={showHidden}
                className={look(false)}
                onClick={() => setShowHidden((value) => !value)}
              >
                <Face icon="window" ring={ringFor(false)} />
                More ({hidden.length})
              </button>
            ) : null}
          </nav>
          {more.before ? (
            <span
              aria-hidden="true"
              data-overflow-cue="before"
              className="pointer-events-none absolute inset-y-0 left-0.5 flex w-3 items-center justify-center font-mono text-sm leading-none text-[rgb(var(--dock-accent))]"
            >
              ‹
            </span>
          ) : null}
          {more.after ? (
            <span
              aria-hidden="true"
              data-overflow-cue="after"
              className="pointer-events-none absolute inset-y-0 right-0.5 flex w-3 items-center justify-center font-mono text-sm leading-none text-[rgb(var(--dock-accent))]"
            >
              ›
            </span>
          ) : null}
        </div>
        {onOpenPalette ? (
          <div className="flex shrink-0 gap-0.5 p-1 pl-0 sm:gap-1">
            {separator}
            <button
              ref={paletteRef}
              type="button"
              data-tip="Command palette · Ctrl/⌘ K"
              aria-haspopup="dialog"
              className={look(false)}
              onClick={onOpenPalette}
            >
              <Face icon="grid" ring={ringFor(false)} />
              Commands
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
