"use client";

import React, { useEffect, useState } from "react";

/**
 * Stable first render. The server and the first client render must produce the
 * same markup, so the clock starts as a fixed placeholder (same width as a real
 * HH:MM:SS value) and the real time is filled in after mount.
 */
export const STATUS_BAR_TIME_PLACEHOLDER = "--:--:--";

export function StatusBar() {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const timer = window.setInterval(() => setTime(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="flex h-10 items-center justify-between border-b border-white/10 bg-observatory-panel/95 px-4 font-mono text-[11px] text-observatory-muted backdrop-blur">
      <span>◈ MYSTIFY OBSERVATORY</span>
      <span>
        {time
          ? time.toLocaleTimeString([], { hour12: false })
          : STATUS_BAR_TIME_PLACEHOLDER}
      </span>
    </header>
  );
}
