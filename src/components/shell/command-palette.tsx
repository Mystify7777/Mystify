"use client";

import { useSheetHistory } from "./use-sheet-history";
import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  buildSections,
  commandType,
  formatAgo,
  type PaletteSection,
} from "@/components/shell/command-palette-model";
import {
  clearRecents,
  loadRecents,
  recordRecent,
} from "@/components/shell/command-recents";
import { Icon } from "@/components/shell/icons";
import { useSessionTime } from "@/components/shell/session";
import type { CommandAction } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** Lets Ctrl/⌘+K and "/" open the palette from anywhere. */
  onOpen?: () => void;
  /** When the session began; Engineer's footer shows the time since. */
  startedAt?: number | null;
}

// The compact shell uses a sheet through portrait tablet and landscape.
const DESKTOP_QUERY = "(min-width: 1024px)";

/** A soft fade on each edge of a scrolling row that has more beyond it. */
function fadeEdges(more: { before: boolean; after: boolean }) {
  if (!more.before && !more.after) return undefined;
  const mask = `linear-gradient(90deg, transparent 0, #000 ${
    more.before ? 24 : 0
  }px, #000 calc(100% - ${more.after ? 24 : 0}px), transparent 100%)`;
  return { maskImage: mask, WebkitMaskImage: mask };
}

type Intent = "default" | "new-window" | "background";

const ACCENT: Record<
  ObservatoryMode,
  { frame: string; active: string; text: string; badge: string }
> = {
  recruiter: {
    frame: "border-observatory-amber/30",
    active: "bg-observatory-amber/10",
    text: "text-observatory-amber",
    badge: "text-observatory-amber",
  },
  explorer: {
    frame: "border-observatory-violet/30",
    active: "bg-observatory-violet/10",
    text: "text-observatory-violet",
    badge: "text-observatory-violet",
  },
  engineer: {
    frame: "border-observatory-cyan/30",
    active: "bg-observatory-cyan/10",
    text: "text-observatory-cyan",
    badge: "text-observatory-cyan",
  },
};

const EMPTY: Record<ObservatoryMode, { title: string; hint: string }> = {
  recruiter: {
    title: "No matching commands.",
    hint: "Try a different search.",
  },
  explorer: { title: "The observatory finds nothing.", hint: "Look deeper." },
  engineer: { title: "0 commands matched query.", hint: "Refine or expand." },
};

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

function useNarrow(active: boolean) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!active || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const update = () => setNarrow(!query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, [active]);
  return narrow;
}

function EmptyIcon({ mode }: { mode: ObservatoryMode }) {
  const common = {
    "aria-hidden": true,
    viewBox: "0 0 24 24",
    className: "h-6 w-6 fill-none stroke-current",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (mode === "explorer") {
    return (
      <svg {...common}>
        <path d="M5 17l4-6 5 3 5-8M5 17h.01M9 11h.01M14 14h.01M19 6h.01" />
      </svg>
    );
  }
  if (mode === "engineer") {
    return (
      <svg {...common}>
        <path d="M2 12h5l2-6 4 12 2-6h7" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4" />
    </svg>
  );
}

function SessionSummary({
  startedAt,
  count,
}: {
  startedAt: number | null;
  count: number;
}) {
  const time = useSessionTime(startedAt);
  return (
    <span>
      Session: {time} · Commands: {count}
    </span>
  );
}

export function CommandPalette({
  open,
  onClose: dismiss,
  onOpen,
  startedAt = null,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<ReturnType<typeof loadRecents>>([]);
  const [now, setNow] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Narrow screens: sections the visitor opened or closed by hand.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const mode = useObservatoryStore((state) => state.mode) ?? "recruiter";
  const allCommands = useObservatoryStore((state) => state.commands);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  // The category chips scroll sideways on a phone. Which edges have more
  // beyond them, so the row can say so.
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipsMore, setChipsMore] = useState({ before: false, after: false });
  const readChips = useCallback(() => {
    const row = chipsRef.current;
    if (!row) return;
    const before = row.scrollLeft > 1;
    const after = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setChipsMore((current) =>
      current.before === before && current.after === after
        ? current
        : { before, after },
    );
  }, []);
  useLayoutEffect(readChips);
  useEffect(() => {
    window.addEventListener("resize", readChips);
    return () => window.removeEventListener("resize", readChips);
  }, [readChips]);
  const narrow = useNarrow(open);
  const finish = useSheetHistory("search", open && narrow, dismiss, onOpen);
  const onClose = () => finish();

  const commands = useMemo(
    () =>
      allCommands.filter(
        (command) =>
          command.palette !== false &&
          (!narrow || (command.type !== "LAY" && !command.unavailable)),
      ),
    [allCommands, narrow],
  );
  const searching = query.trim() !== "";
  const sections = useMemo(
    () => buildSections(commands, query, recent, mode),
    [commands, query, recent, mode],
  );
  // On a narrow screen only the first section is open until the visitor opens
  // more; a search opens everything, since the matches are what they want.
  const collapsed = useMemo(() => {
    const keys = new Set<string>();
    if (!narrow || searching) return keys;
    sections.forEach((section, index) => {
      if (!(toggled[section.key] ?? index === 0)) keys.add(section.key);
    });
    return keys;
  }, [narrow, searching, sections, toggled]);
  const visible = useMemo(
    () => sections.filter((section) => !collapsed.has(section.key)),
    [sections, collapsed],
  );
  const flat = useMemo(
    () => visible.flatMap((section) => section.commands),
    [visible],
  );
  const active = flat.find((command) => command.id === activeId) ?? flat[0];
  const executable = commands.filter((command) => !command.unavailable).length;
  // Only options may live inside the listbox, so the controls that act on its
  // groups (collapse, clear recent) are rendered beside it, not in it.
  const hasOptions = flat.length > 0;
  const hasRecent = !searching && sections.some((s) => s.key === "recent");
  const canCollapse = narrow && !searching && sections.length > 1;

  // Global triggers while closed: Ctrl/⌘+K, or "/" outside a text field.
  useEffect(() => {
    if (open || !onOpen) return;
    const onKey = (event: KeyboardEvent) => {
      const chord =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      const slash =
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditable(event.target);
      if (!chord && !slash) return;
      event.preventDefault();
      onOpen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  // Focus the search field, and hand focus back to whatever opened the palette.
  // This cleanup runs before the effects of whatever a command opened, so a
  // command that moves focus into its own view still wins.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      const restore = () => {
        // A command may open another dialog; its focus takes priority.
        if (document.querySelector('[role="dialog"]:focus-within')) return;
        opener?.focus({ preventScroll: true });
      };
      if (window.matchMedia?.("(min-width: 1024px)").matches === false)
        queueMicrotask(restore);
      else restore();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !narrow) return;
    const main = document.querySelector<HTMLElement>("main");
    const previouslyInert = main?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    if (main) main.inert = true;
    document.body.style.overflow = "hidden";
    return () => {
      if (main) main.inert = previouslyInert;
      document.body.style.overflow = previousOverflow;
    };
  }, [open, narrow]);

  // Recent is read when the palette opens (and if the mode changes under it),
  // never during render, so the server and first client render agree.
  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveId(null);
      setToggled({});
      return;
    }
    setRecent(loadRecents(mode));
    setNow(Date.now());
  }, [open, mode]);

  useEffect(() => {
    if (!active) return;
    document
      .getElementById(`${listId}-${active.id}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, listId]);

  if (!open) return null;

  const accent = ACCENT[mode];

  const run = (command: CommandAction, intent: Intent = "default") => {
    if (command.unavailable) return;
    const action =
      intent === "new-window"
        ? command.executeInNewWindow
        : intent === "background"
          ? command.executeInBackground
          : command.execute;
    // A modifier the command does not support does nothing: it never falls
    // back to the plain action.
    if (!action) return;
    setRecent(recordRecent(mode, command.id, Date.now()));
    finish(action);
  };

  const move = (step: number) => {
    if (flat.length === 0) return;
    const index = active ? flat.indexOf(active) : 0;
    setActiveId(flat[(index + step + flat.length) % flat.length].id);
  };

  // Tab jumps to the first command of the next (Shift+Tab: previous) section.
  // It walks every section, collapsed or not: on a narrow screen the one it
  // lands on is opened, so the keyboard reaches what a tap on its header would.
  const cycleSection = (step: number) => {
    if (sections.length < 2) return;
    const current = sections.findIndex((section) =>
      active ? section.commands.includes(active) : false,
    );
    const next =
      sections[
        (Math.max(current, 0) + step + sections.length) % sections.length
      ];
    if (collapsed.has(next.key)) {
      setToggled((state) => ({ ...state, [next.key]: true }));
    }
    setActiveId(next.commands[0].id);
  };

  // Focusing a chip that is partly scrolled out of its row leaves most of it,
  // and its focus ring, hidden. Bring all of it into view.
  const focusControl = (element: HTMLElement | null | undefined) => {
    element?.focus();
    element?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (
      event.key === "Escape" ||
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")
    ) {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home" && flat.length) {
      event.preventDefault();
      setActiveId(flat[0].id);
    } else if (event.key === "End" && flat.length) {
      event.preventDefault();
      setActiveId(flat[flat.length - 1].id);
    } else if (event.key === "Enter") {
      // Enter on a control (collapse, clear, close) activates that control.
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!active || event.altKey) return;
      const modified = event.ctrlKey || event.metaKey;
      if (event.shiftKey && modified) return;
      run(
        active,
        event.shiftKey ? "new-window" : modified ? "background" : "default",
      );
    } else if (event.key === "Tab") {
      event.preventDefault();
      const controls = Array.from(
        controlsRef.current?.querySelectorAll("button") ?? [],
      );
      if (event.target instanceof HTMLButtonElement) {
        const index = controls.indexOf(event.target);
        const next = index + (event.shiftKey ? -1 : 1);
        focusControl(controls[next] ?? inputRef.current);
        return;
      }
      if (event.shiftKey && controls.length) {
        focusControl(controls[controls.length - 1]);
        return;
      }
      cycleSection(event.shiftKey ? -1 : 1);
    }
  };

  const empty = EMPTY[mode];
  const activeSupportsWindow = Boolean(active?.executeInNewWindow);

  const summary =
    mode === "engineer" ? (
      <SessionSummary startedAt={startedAt} count={executable} />
    ) : (
      <span>
        {executable} {executable === 1 ? "command" : "commands"}{" "}
        {mode === "recruiter" ? "available" : "catalogued"}
      </span>
    );

  const renderRow = (command: CommandAction, section: PaletteSection) => {
    const isActive = command === active;
    const unavailable = command.unavailable;
    const recentAt = section.recentAt?.get(command.id);
    const meta = unavailable
      ? unavailable === "locked"
        ? "Locked"
        : "Disabled"
      : recentAt !== undefined
        ? formatAgo(recentAt, now)
        : null;
    return (
      <div
        key={command.id}
        id={`${listId}-${command.id}`}
        role="option"
        aria-selected={isActive}
        aria-disabled={unavailable ? true : undefined}
        aria-keyshortcuts={
          command.executeInNewWindow ? "Shift+Enter" : undefined
        }
        className={`group flex h-12 items-center gap-3 rounded-xl px-3 transition-colors motion-reduce:transition-none ${
          unavailable ? "cursor-not-allowed opacity-60" : "cursor-pointer"
        } ${isActive ? accent.active : "hover:bg-white/5"}`}
        onMouseMove={() => setActiveId(command.id)}
        onClick={() => run(command)}
      >
        <span
          aria-hidden="true"
          className={`w-9 shrink-0 font-mono text-[10px] ${accent.badge}`}
        >
          [{commandType(command)}]
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm leading-5 text-observatory-ink">
            {command.label}
          </span>
          {command.description ? (
            <span className="block truncate text-xs leading-4 text-observatory-muted">
              {command.description}
            </span>
          ) : null}
        </span>
        {meta ? (
          <span
            className={`shrink-0 whitespace-nowrap font-mono text-[10px] text-observatory-muted ${
              unavailable === "disabled"
                ? "rounded border border-white/20 px-1.5 py-0.5 uppercase tracking-wider"
                : ""
            }`}
          >
            {meta}
          </span>
        ) : null}
        {unavailable === "locked" ? (
          <span aria-hidden="true" className="shrink-0 text-observatory-muted">
            <Icon name="lock" />
          </span>
        ) : null}
        {command.executeInNewWindow ? (
          <span
            aria-hidden="true"
            title="Shift+Enter opens in a new window"
            className={`shrink-0 text-observatory-muted transition-opacity motion-reduce:transition-none group-hover:opacity-100 ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
          >
            <Icon name="window" />
          </span>
        ) : null}
      </div>
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-end bg-black/40 backdrop-blur-sm lg:block lg:p-4"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        data-mode={mode}
        data-layout={narrow ? "sheet" : "dialog"}
        className={`flex max-h-[calc(100dvh-env(safe-area-inset-top,0px))] w-full flex-col overflow-hidden rounded-t-2xl border border-b-0 bg-observatory-panel pb-[env(safe-area-inset-bottom,0px)] shadow-2xl lg:mx-auto lg:mt-[12dvh] lg:max-h-[calc(100dvh-12dvh-2rem)] lg:w-[min(45rem,80vw)] lg:rounded-2xl lg:border-b lg:pb-0 ${accent.frame}`}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-white/20 lg:hidden"
        />
        <div className="flex shrink-0 items-center border-b border-white/10">
          <span aria-hidden="true" className={`pl-4 ${accent.text}`}>
            <Icon name="search" />
          </span>
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded={hasOptions}
            aria-controls={hasOptions ? listId : undefined}
            aria-activedescendant={
              active ? `${listId}-${active.id}` : undefined
            }
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveId(null);
            }}
            aria-label="Search actions"
            placeholder="Search the observatory..."
            className="min-w-0 flex-1 bg-transparent px-3 py-3 font-mono text-sm text-observatory-ink outline-none placeholder:text-observatory-muted"
          />
          <kbd className="mr-3 hidden rounded border border-white/10 px-1.5 font-mono text-[10px] text-observatory-muted lg:inline">
            ESC
          </kbd>
          <button
            type="button"
            aria-label="Close command palette"
            onClick={onClose}
            className="mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-observatory-muted hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current lg:hidden"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ×
            </span>
          </button>
        </div>

        {canCollapse || hasRecent ? (
          <div
            role="group"
            aria-label="Category controls"
            ref={controlsRef}
            data-controls
            className="flex shrink-0 items-center gap-2 px-3 pt-2 font-mono text-[10px] tracking-wider"
          >
            <div
              ref={chipsRef}
              data-controls-scroll
              onScroll={readChips}
              style={fadeEdges(chipsMore)}
              className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto"
            >
              {/* A keyboard hint: no use to a touch screen, where it only takes room. */}
              <span className="shrink-0 normal-case [@media(pointer:coarse)]:hidden">
                Shift+Tab
              </span>
              {canCollapse
                ? sections.map((section) => {
                    const isCollapsed = collapsed.has(section.key);
                    return (
                      <button
                        key={section.key}
                        type="button"
                        data-toggle={section.key}
                        aria-expanded={!isCollapsed}
                        aria-controls={
                          hasOptions
                            ? `${listId}-group-${section.key}`
                            : undefined
                        }
                        onClick={() => {
                          setToggled((current) => ({
                            ...current,
                            [section.key]: isCollapsed,
                          }));
                          inputRef.current?.focus();
                        }}
                        className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-2.5 text-left uppercase text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                      >
                        <span aria-hidden="true">
                          {isCollapsed ? "▸" : "▾"}
                        </span>
                        {section.title} ({section.commands.length})
                      </button>
                    );
                  })
                : null}
            </div>
            {/* Outside the scrolling chips, so it is always on screen. */}
            {hasRecent ? (
              <button
                type="button"
                aria-label="Clear recent commands"
                onClick={() => {
                  setRecent(clearRecents(mode));
                  inputRef.current?.focus();
                }}
                className="min-h-8 shrink-0 px-1 text-observatory-muted hover:text-observatory-ink"
              >
                Clear recent
              </button>
            ) : null}
          </div>
        ) : null}

        {hasOptions ? (
          <div
            id={listId}
            role="listbox"
            aria-label="Actions"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 lg:max-h-[min(24rem,50dvh)] lg:flex-[0_1_auto]"
          >
            {sections.map((section) => {
              const titleId = `${listId}-${section.key}`;
              return (
                <div
                  key={section.key}
                  id={`${listId}-group-${section.key}`}
                  role="group"
                  aria-labelledby={titleId}
                  className={
                    section.key === "chaos"
                      ? "mt-2 rounded-xl border border-observatory-chaos/30 p-1"
                      : undefined
                  }
                >
                  {/* The group is named by the title below; the visible copy is
                      hidden from assistive technology so it is not read twice. */}
                  <div
                    aria-hidden="true"
                    className="flex items-center gap-2 px-3 pb-1 pt-2 font-mono text-[10px] tracking-wider"
                  >
                    <span
                      id={titleId}
                      className={`uppercase ${section.key === "chaos" ? "text-observatory-chaos" : accent.text}`}
                    >
                      {section.title}
                    </span>
                    {section.badge ? (
                      <span className="text-observatory-muted">
                        [{section.badge}]
                      </span>
                    ) : null}
                  </div>
                  {collapsed.has(section.key)
                    ? null
                    : section.commands.map((command) =>
                        renderRow(command, section),
                      )}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            role="status"
            className="flex min-h-0 flex-1 flex-col items-center gap-1 px-3 py-8 text-center font-mono text-xs text-observatory-muted"
          >
            <span aria-hidden="true" className={`mb-2 ${accent.text}`}>
              <EmptyIcon mode={mode} />
            </span>
            {sections.length === 0 ? (
              <>
                <span>{empty.title}</span>
                <span>{empty.hint}</span>
              </>
            ) : (
              <span>
                Every category is collapsed. Open one to see commands.
              </span>
            )}
          </div>
        )}

        {active ? (
          // The rows are one line each, so a long name or description is cut
          // off there. The selected entry's full text is shown here instead.
          // It repeats the option's accessible name, so it is hidden from
          // assistive technology.
          <div
            aria-hidden="true"
            data-active-detail
            className="shrink-0 border-t border-white/10 px-4 py-2"
          >
            <p className="text-xs leading-5 text-observatory-ink">
              {active.label}
            </p>
            {active.description ? (
              <p className="text-xs leading-5 text-observatory-muted">
                {active.description}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-4 py-2 font-mono text-[10px] text-observatory-muted">
          {summary}
          <span className="hidden items-center gap-3 lg:flex">
            <span>Navigate: ↑↓</span>
            <span>Select: Enter</span>
            <span className={activeSupportsWindow ? undefined : "invisible"}>
              New window: Shift+Enter
            </span>
            <span>Close: Esc</span>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
