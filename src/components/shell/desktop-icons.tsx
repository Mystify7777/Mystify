"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface DesktopIcon {
  id: string;
  title: string;
  /** One short line under the title, e.g. its verification state. */
  caption?: string;
  /** Where the icon goes in a browser tab. A real link, so the browser's own
   * new-tab gestures work. */
  href: string;
  /** Opens it in a shell window. */
  onOpen: () => void;
  /** The site's own icon. Falls back to the first letter if it will not load. */
  iconUrl?: string;
}

const ACCENT: Record<ObservatoryMode, string> = {
  recruiter: "border-observatory-amber/40 text-observatory-amber",
  explorer: "border-observatory-violet/40 text-observatory-violet",
  engineer: "border-observatory-cyan/40 text-observatory-cyan",
};
const FOCUS: Record<ObservatoryMode, string> = {
  recruiter: "focus-visible:outline-observatory-amber",
  explorer: "focus-visible:outline-observatory-violet",
  engineer: "focus-visible:outline-observatory-cyan",
};

// `any-pointer`, not `pointer`: a touchscreen laptop has a mouse as its main
// pointer, but a touch tap should still open a tab.
const COARSE = "(any-pointer: coarse)";

function subscribeCoarse(onChange: () => void) {
  const query = window.matchMedia?.(COARSE);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

/** True when the device has a touch screen: tapping then opens a new tab. */
export function useCoarsePointer() {
  return useSyncExternalStore(
    subscribeCoarse,
    () => window.matchMedia?.(COARSE).matches ?? false,
    () => false,
  );
}

const MENU_ITEM =
  "block w-full px-3 py-2 text-left font-mono text-xs text-observatory-ink hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none [@media(pointer:coarse)]:min-h-11";

function IconTile({ icon, accent }: { icon: DesktopIcon; accent: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden="true"
      className={`flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border bg-observatory-panel/80 font-mono text-lg ${accent}`}
    >
      {icon.iconUrl && !failed ? (
        // The site's own file, loaded straight from its host: not a build
        // asset, so next/image does not apply.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={icon.iconUrl}
          alt=""
          className="h-8 w-8 object-contain"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        icon.title.charAt(0)
      )}
    </span>
  );
}

interface MenuState {
  icon: DesktopIcon;
  x: number;
  y: number;
}

/**
 * A mode's desktop: icons for what is worth opening from here. Apps are in the
 * dock, so they are not repeated. Each icon is a real link: a plain click
 * opens a shell window; a modified click, a middle click or the browser's own
 * "open in new tab" opens a tab; on a touch screen a tap always opens a tab.
 * The right-click menu offers the same two choices.
 */
export function DesktopIcons({
  label,
  hint,
  accent,
  icons,
  side = "left",
}: {
  label: string;
  /** Said to assistive technology; the desktop itself stays quiet. */
  hint: string;
  accent: ObservatoryMode;
  icons: readonly DesktopIcon[];
  /** Which screen edge the icons line up along. The centre stays empty. */
  side?: "left" | "right";
}) {
  const coarse = useCoarsePointer();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLElement | null>(null);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setMenu(null);
    if (restoreFocus) origin.current?.focus();
  }, []);

  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) closeMenu(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const items = [
        ...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ??
          []),
      ];
      const at = items.indexOf(document.activeElement as HTMLElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(at + step + items.length) % items.length]?.focus();
    };
    const close = () => closeMenu(false);
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu, closeMenu]);

  return (
    // Fixed to a screen edge, between the status bar and the dock. Icons stack
    // down the edge and start a new column when the screen is short. Windows
    // (z 10 and up) sit above them.
    <section
      aria-label={label}
      data-desktop-icons
      className={`pointer-events-none fixed top-12 z-[5] bottom-[calc(var(--shell-bottom,5rem)+0.5rem)] ${
        side === "left" ? "left-2" : "right-2 xl:top-48"
      }`}
    >
      <p className="sr-only">{hint}</p>
      <ul
        className={`flex h-full flex-col flex-wrap content-start gap-1 ${
          side === "right" ? "content-end" : ""
        }`}
      >
        {icons.map((icon) => (
          <li key={icon.id} className="pointer-events-auto">
            <a
              href={icon.href}
              target="_blank"
              rel="noopener noreferrer"
              data-desktop-icon={icon.id}
              className={`group flex w-28 flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center hover:border-white/10 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 ${FOCUS[accent]}`}
              onClick={(event) => {
                // Leave every browser gesture alone: a modified click opens a
                // tab, and a tap on a touch screen always does.
                if (
                  coarse ||
                  event.button !== 0 ||
                  event.ctrlKey ||
                  event.metaKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return;
                }
                event.preventDefault();
                icon.onOpen();
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                origin.current = event.currentTarget;
                const box = event.currentTarget.getBoundingClientRect();
                // A keyboard-opened menu reports no pointer position.
                const keyboard = event.clientX === 0 && event.clientY === 0;
                setMenu({
                  icon,
                  x: keyboard ? box.left + box.width / 2 : event.clientX,
                  y: keyboard ? box.bottom : event.clientY,
                });
              }}
            >
              <IconTile icon={icon} accent={ACCENT[accent]} />
              <span className="font-mono text-xs text-observatory-ink">
                {icon.title}
              </span>
              {icon.caption ? (
                <span className="text-[11px] leading-4 text-observatory-muted">
                  {icon.caption}
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
      {menu ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`${menu.icon.title} options`}
          // The section is pointer-events-none so the empty desktop stays clickable;
          // the menu must opt back in, or clicks fall through to what is under it.
          className="pointer-events-auto fixed z-50 min-w-44 overflow-hidden rounded-lg border border-white/15 bg-observatory-panel py-1 shadow-2xl"
          style={{
            left: Math.min(menu.x, window.innerWidth - 190),
            top: Math.min(menu.y, window.innerHeight - 100),
          }}
        >
          <button
            type="button"
            role="menuitem"
            className={MENU_ITEM}
            onClick={() => {
              closeMenu(false);
              menu.icon.onOpen();
            }}
          >
            Open in window
          </button>
          <a
            role="menuitem"
            className={MENU_ITEM}
            href={menu.icon.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => closeMenu(false)}
          >
            Open in new tab ↗
          </a>
        </div>
      ) : null}
    </section>
  );
}
