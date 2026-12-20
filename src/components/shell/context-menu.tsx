"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useChosenBackground, setBackground } from "./background-choice";
import {
  BACKGROUNDS,
  NEW_ISSUE_URL,
  pickBackground,
  resetAnimations,
  viewSourceUrl,
  type Environment,
} from "./context-menu-model";
import { resetObservatory } from "./reset-observatory";
import { OPEN_MODE_SWITCH_EVENT } from "./mode-switch";
import { useMotionPreference } from "./motion-preference";
import { enterFullscreen } from "@/features/observatory-boot/fullscreen";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

// Same accents as the rest of the shell; the gateway has no mode yet.
const FRAME: Record<Environment, string> = {
  gateway: "border-white/20",
  recruiter: "border-observatory-amber/45",
  explorer: "border-observatory-violet/45",
  engineer: "border-observatory-cyan/45",
};
const ITEM_TINT: Record<Environment, string> = {
  gateway: "hover:bg-white/10 focus-visible:bg-white/10",
  recruiter:
    "hover:bg-observatory-amber/15 hover:text-observatory-amber focus-visible:bg-observatory-amber/15 focus-visible:text-observatory-amber",
  explorer:
    "hover:bg-observatory-violet/15 hover:text-observatory-violet focus-visible:bg-observatory-violet/15 focus-visible:text-observatory-violet",
  engineer:
    "hover:bg-observatory-cyan/15 hover:text-observatory-cyan focus-visible:bg-observatory-cyan/15 focus-visible:text-observatory-cyan",
};

const ITEM =
  "flex w-full items-center justify-between gap-4 px-3 py-2 text-left font-mono text-xs text-observatory-ink focus-visible:outline-none aria-disabled:cursor-default aria-disabled:text-observatory-muted aria-disabled:hover:bg-transparent aria-disabled:hover:text-observatory-muted [@media(pointer:coarse)]:min-h-11";

// Places that keep the browser's own menu: editing, links, and selected text
// (so Copy still works).
const NATIVE =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], a[href]';
// Long-press must not steal a press meant for a control.
const CONTROLS =
  'button, [role="button"], [role^="menu"], [role="dialog"], nav';

const LONG_PRESS_MS = 550;
const LONG_PRESS_SLOP = 10;

function keepsNativeMenu(target: EventTarget | null) {
  if (target instanceof Element && target.closest(NATIVE)) return true;
  return (window.getSelection()?.toString() ?? "") !== "";
}

interface Entry {
  id: string;
  label: string;
  hint?: string;
  href?: string;
  checked?: boolean;
  disabled?: boolean;
  title?: string;
  divider?: boolean;
  run?: () => void;
}

/**
 * The shell's own right-click menu (long-press on touch; the context-menu key
 * or Shift+F10 from the keyboard). It stays out of the way of text fields,
 * links, selected text and anything else that already has its own menu.
 */
export function ShellContextMenu({
  mode,
  onOpenPalette,
  reload = () => window.location.reload(),
}: {
  mode: ObservatoryMode | null;
  onOpenPalette: () => void;
  reload?: () => void;
}) {
  const environment: Environment = mode ?? "gateway";
  const addNotification = useObservatoryStore((state) => state.addNotification);
  const motion = useMotionPreference();
  const chosenBackground = useChosenBackground(environment);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback((x: number, y: number) => {
    opener.current = document.activeElement as HTMLElement | null;
    setMenu({ x, y });
  }, []);

  const close = useCallback((restoreFocus: boolean) => {
    setMenu(null);
    if (restoreFocus) opener.current?.focus({ preventScroll: true });
  }, []);

  // Opening: right-click, the keyboard, and a touch long-press.
  useEffect(() => {
    let timer: number | undefined;
    let start = { x: 0, y: 0 };
    const cancel = () => window.clearTimeout(timer);

    const onContextMenu = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) {
        event.preventDefault();
        return;
      }
      // Something closer (a desktop icon, the dock) already took this one.
      if (event.defaultPrevented || keepsNativeMenu(event.target)) return;
      event.preventDefault();
      cancel();
      // The keyboard reports no pointer position: use the focused control.
      if (event.clientX === 0 && event.clientY === 0) {
        const focused = document.activeElement;
        const box =
          focused && focused !== document.body
            ? focused.getBoundingClientRect()
            : null;
        open(
          box ? box.left + box.width / 2 : window.innerWidth / 2,
          box ? box.bottom : window.innerHeight / 2,
        );
        return;
      }
      open(event.clientX, event.clientY);
    };

    const swallowNextClick = () => {
      // The finger is still down when the menu opens; its release would
      // otherwise click whatever is underneath.
      const eat = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      window.addEventListener("click", eat, { capture: true, once: true });
      window.setTimeout(
        () => window.removeEventListener("click", eat, { capture: true }),
        700,
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      const target = event.target;
      if (
        (target instanceof Element && target.closest(CONTROLS)) ||
        keepsNativeMenu(target)
      ) {
        return;
      }
      start = { x: event.clientX, y: event.clientY };
      cancel();
      timer = window.setTimeout(() => {
        if ((window.getSelection()?.toString() ?? "") !== "") return;
        swallowNextClick();
        open(start.x, start.y);
      }, LONG_PRESS_MS);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (
        Math.hypot(event.clientX - start.x, event.clientY - start.y) >
        LONG_PRESS_SLOP
      ) {
        cancel();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", cancel);
    document.addEventListener("pointercancel", cancel);
    document.addEventListener("scroll", cancel, true);
    return () => {
      cancel();
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", cancel);
      document.removeEventListener("pointercancel", cancel);
      document.removeEventListener("scroll", cancel, true);
    };
  }, [open]);

  // While open: focus the first item, keep it inside the screen, and close on
  // Escape, Tab, an outside press, resize or scroll.
  useLayoutEffect(() => {
    const element = menuRef.current;
    if (!menu || !element) return;
    const box = element.getBoundingClientRect();
    element.style.left = `${Math.max(8, Math.min(menu.x, window.innerWidth - box.width - 8))}px`;
    element.style.top = `${Math.max(8, Math.min(menu.y, window.innerHeight - box.height - 8))}px`;
    element.querySelector<HTMLElement>("[role^=menuitem]")?.focus();
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") {
        event.preventDefault();
        close(true);
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const items = [
        ...(menuRef.current?.querySelectorAll<HTMLElement>(
          "[role^=menuitem]",
        ) ?? []),
      ];
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? items.length - 1
            : (at + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
              items.length;
      items[next]?.focus();
    };
    const away = () => close(false);
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", away);
    window.addEventListener("scroll", away, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", away);
      window.removeEventListener("scroll", away, true);
    };
  }, [menu, close]);

  if (typeof document === "undefined") return null;

  const backgrounds = BACKGROUNDS[environment];
  const canChangeBackground = backgrounds.length > 1;
  const canFullscreen = document.fullscreenEnabled === true;
  const inFullscreen = Boolean(document.fullscreenElement);

  const entries: Entry[] = [
    { id: "refresh", label: "Refresh", run: reload },
    {
      id: "background",
      label: "Change background",
      disabled: !canChangeBackground,
      title: canChangeBackground
        ? undefined
        : "No other backgrounds for this screen yet",
      run: () => {
        const next = pickBackground(backgrounds, chosenBackground);
        if (next) setBackground(environment, next);
      },
    },
    ...(mode
      ? [
          {
            id: "mode",
            label: "Switch mode",
            run: () => window.dispatchEvent(new Event(OPEN_MODE_SWITCH_EVENT)),
          },
        ]
      : []),
    {
      id: "palette",
      label: "Command palette",
      hint: "Ctrl/⌘ K",
      run: onOpenPalette,
    },
    {
      id: "motion",
      label: "Reduce motion",
      checked: motion.reduced,
      disabled: motion.system,
      hint: motion.system ? "system" : undefined,
      run: motion.toggle,
    },
    ...(canFullscreen
      ? [
          {
            id: "fullscreen",
            label: inFullscreen ? "Exit full screen" : "Full screen",
            run: () => {
              if (inFullscreen)
                void document.exitFullscreen().catch(() => undefined);
              else enterFullscreen();
            },
          },
        ]
      : []),
    {
      id: "source",
      label: "View source",
      hint: "↗",
      href: viewSourceUrl(environment),
      divider: true,
    },
    { id: "issue", label: "Report an issue", hint: "↗", href: NEW_ISSUE_URL },
    {
      id: "animations",
      label: "Reset animations",
      divider: true,
      run: () => {
        resetAnimations();
        addNotification({
          id: `intro-reset-${Date.now()}`,
          createdAt: Date.now(),
          message: "Every intro will play on your next visit.",
          severity: "info",
        });
      },
    },
    { id: "hard-reset", label: "Hard reset…", run: () => setConfirming(true) },
  ];

  const select = (entry: Entry) => {
    if (entry.disabled) return;
    close(false);
    entry.run?.();
  };

  return (
    <>
      {menu
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label="Observatory options"
              data-shell-context-menu
              className={`fixed z-[1200] w-60 overflow-hidden rounded-lg border bg-observatory-panel py-1 shadow-2xl ${FRAME[environment]}`}
              style={{ left: menu.x, top: menu.y }}
            >
              {entries.map((entry) => {
                const common = {
                  title: entry.title,
                  className: `${ITEM} ${ITEM_TINT[environment]}`,
                };
                const body = (
                  <>
                    <span>{entry.label}</span>
                    {entry.checked !== undefined ? (
                      <span aria-hidden="true">
                        {entry.checked ? "On" : "Off"}
                      </span>
                    ) : entry.hint ? (
                      <span
                        aria-hidden={entry.hint === "↗" || undefined}
                        className="text-observatory-muted"
                      >
                        {entry.hint}
                      </span>
                    ) : null}
                  </>
                );
                return (
                  <React.Fragment key={entry.id}>
                    {entry.divider ? (
                      <div role="separator" className="my-1 h-px bg-white/10" />
                    ) : null}
                    {entry.href ? (
                      <a
                        {...common}
                        role="menuitem"
                        href={entry.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => close(false)}
                      >
                        {body}
                      </a>
                    ) : (
                      <button
                        {...common}
                        type="button"
                        role={
                          entry.checked !== undefined
                            ? "menuitemcheckbox"
                            : "menuitem"
                        }
                        aria-checked={entry.checked}
                        aria-disabled={entry.disabled || undefined}
                        onClick={() => select(entry)}
                      >
                        {body}
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </div>,
            document.body,
          )
        : null}
      {confirming ? (
        <ModalOverlay
          title="Reset the Observatory?"
          onClose={() => setConfirming(false)}
        >
          <p className="text-xs leading-5 text-observatory-muted">
            This forgets your chosen mode, intro progress, visit count and every
            other setting saved in this browser, then loads the entry page as if
            you had never visited.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              data-autofocus
              className="min-h-10 flex-1 rounded-lg border border-white/10 px-3 hover:bg-white/5"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="min-h-10 flex-1 rounded-lg bg-observatory-ink px-3 text-observatory-surface"
              onClick={() => {
                resetObservatory();
              }}
            >
              Reset everything
            </button>
          </div>
        </ModalOverlay>
      ) : null}
    </>
  );
}
