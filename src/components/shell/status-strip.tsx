"use client";

import React, { useEffect, useState } from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import { useSessionTime } from "@/components/shell/session";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";
import packageJson from "../../../package.json";

export const STRIP_HIDE_AFTER_MS = 5_000;
const REVEAL_ZONE_PX = 96;

/**
 * Bottom log strip. Every value is something this browser actually knows. As
 * in the behaviour spec, it fades out in Recruiter and Explorer until the
 * pointer nears the bottom edge, and stays put in Engineer.
 */
export function StatusStrip({
  mode,
  startedAt,
}: {
  mode: ObservatoryMode;
  startedAt: number | null;
}) {
  const activeTitle = useObservatoryStore(
    (state) =>
      state.windows.find(
        (window) =>
          window.id === state.activeWindowId &&
          window.isOpen &&
          !window.isMinimized,
      )?.title,
  );
  const sessionTime = useSessionTime(startedAt);
  const [secure, setSecure] = useState<boolean | null>(null);
  const [quiet, setQuiet] = useState(false);
  const autoHides = mode !== "engineer";

  useEffect(() => setSecure(window.location.protocol === "https:"), []);

  useEffect(() => {
    setQuiet(false);
    if (!autoHides) return;
    let timer = window.setTimeout(() => setQuiet(true), STRIP_HIDE_AFTER_MS);
    const reveal = (event: PointerEvent) => {
      if (window.innerHeight - event.clientY > REVEAL_ZONE_PX) return;
      setQuiet(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setQuiet(true), STRIP_HIDE_AFTER_MS);
    };
    window.addEventListener("pointermove", reveal);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", reveal);
    };
  }, [autoHides, mode, activeTitle]);

  const items = [
    [
      "System log",
      activeTitle
        ? `${activeTitle} opened.`
        : "Interface ready. Awaiting input...",
    ],
    ["Perspective", `${MODE_GATEWAY_CONTENT[mode].title} (your choice)`],
    [
      "Connection",
      secure === null ? "Checking..." : secure ? "HTTPS" : "Not encrypted",
    ],
    ["Session time", sessionTime],
  ];

  return (
    <footer
      aria-label="Session status"
      data-quiet={quiet}
      className={`fixed inset-x-0 bottom-0 z-[950] hidden h-9 items-center gap-6 border-t border-white/10 bg-observatory-panel px-4 font-mono text-[10px] text-observatory-muted transition-opacity duration-observatory focus-within:opacity-100 motion-reduce:transition-none [@media(min-width:640px)_and_(min-height:501px)]:flex ${quiet ? "opacity-0" : "opacity-100"}`}
    >
      {items.map(([label, value], index) => (
        <p
          key={label}
          className={`min-w-0 truncate ${index === 0 ? `flex-1 ${MODE_TEXT[mode]}` : index === 2 ? "hidden lg:block" : ""}`}
        >
          <span className="uppercase tracking-wider">{label}</span>{" "}
          <span className="text-observatory-ink">{value}</span>
        </p>
      ))}
      <span>v{packageJson.version}</span>
    </footer>
  );
}
