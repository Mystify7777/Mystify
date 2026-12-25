"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface DesktopIcon {
  id: string;
  title: string;
  /** One short line under the title, e.g. its verification state. */
  caption?: string;
  /** Where the icon goes in a browser tab: a real link, so the browser's own
   * new-tab gestures and the menu's "Open in new tab" work. A plain click
   * never follows it. */
  href: string;
  /** What a plain click or tap does: open the project's details. */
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

const MENU_ITEM =
  "block w-full px-3 py-2 text-left font-mono text-xs text-observatory-ink hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none [@media(pointer:coarse)]:min-h-11";

/**
 * The tile always shows the title's first letter. The site's own icon is laid
 * over it and only takes over once the browser has loaded it, so the tile is
 * never blank while a remote icon is on its way, and stays on the letter if
 * the icon fails. The tile is a fixed size, so nothing moves either way. The
 * result is remembered with the URL it belongs to, so a changed URL starts
 * again from the letter.
 */
function IconTile({ icon, accent }: { icon: DesktopIcon; accent: string }) {
  const url = icon.iconUrl;
  const [result, setResult] = useState<{
    url: string;
    status: "loaded" | "failed";
  } | null>(null);
  const status = url && result?.url === url ? result.status : "loading";
  const showIcon = Boolean(url) && status !== "failed";
  const loaded = showIcon && status === "loaded";

  // An icon already in the browser's cache can finish before React attaches
  // onLoad, so check the element as it mounts.
  const imageRef = useCallback(
    (image: HTMLImageElement | null) => {
      if (image?.complete && image.naturalWidth > 0 && url) {
        setResult({ url, status: "loaded" });
      }
    },
    [url],
  );

  return (
    <span
      aria-hidden="true"
      className={`relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border bg-observatory-panel/80 font-mono text-lg ${accent}`}
    >
      <span className={loaded ? "opacity-0" : undefined}>
        {icon.title.charAt(0)}
      </span>
      {showIcon ? (
        // The site's own file, loaded straight from its host: not a build
        // asset, so next/image does not apply.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // A new URL is a new element, so it cannot show the old picture.
          key={url}
          ref={imageRef}
          src={url}
          alt=""
          className={`absolute inset-0 m-auto h-8 w-8 object-contain ${loaded ? "" : "opacity-0"}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => url && setResult({ url, status: "loaded" })}
          onError={() => url && setResult({ url, status: "failed" })}
        />
      ) : null}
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
 * or tap opens a shell window; a modified click, a middle click or the
 * browser's own "open in new tab" opens a tab.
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
    // Keep Recruiter shortcuts in the page flow below the reopen button on
    // compact screens. A fixed right rail would cover the wrapping navigation.
    <section
      aria-label={label}
      data-desktop-icons
      className={`pointer-events-none z-[5] bottom-[calc(var(--shell-bottom,5rem)+0.5rem)] ${
        // On the left the icons start below the Portfolio navigation, which
        // the shell measures (it wraps, so its height varies).
        side === "left"
          ? "fixed left-2 top-[max(3rem,var(--desktop-icons-top,0px))]"
          : "mt-4 lg:fixed lg:right-2 lg:top-12 lg:mt-0 xl:top-48"
      }`}
    >
      <p className="sr-only">{hint}</p>
      <ul
        className={`gap-1 ${
          side === "right"
            ? "flex flex-wrap justify-center lg:h-full lg:flex-col lg:content-end lg:justify-start"
            : "flex h-full flex-col content-start max-md:pointer-events-auto max-md:overflow-y-auto md:flex-wrap"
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
                // A plain click or tap opens the project's details. Every
                // other browser gesture (a modified click) is left alone and
                // opens the link's tab.
                if (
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
            View details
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
