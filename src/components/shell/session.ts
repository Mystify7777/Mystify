"use client";

import { useEffect, useState } from "react";

/** Time since the shell mounted. Session-local; nothing is sent or stored. */
export function useSessionTime(startedAt: number | null): string {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const total =
    startedAt && now ? Math.max(0, Math.floor((now - startedAt) / 1_000)) : 0;
  return [total / 3600, (total / 60) % 60, total % 60]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");
}
