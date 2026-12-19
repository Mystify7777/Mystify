"use client";

import React, { useEffect, useRef, useState } from "react";
import { CHAOS_COMPONENTS, useChaos } from "@/components/shell/chaos";
import { MoveGrip, useMovablePanel } from "@/components/shell/movable-panel";
import { useObservatoryStore } from "@/state/use-observatory-store";
import packageJson from "../../../package.json";

/**
 * Engineer's session snapshot. Every row is something this browser measured
 * or knows; nothing is a server reading, so there is no health score,
 * response time or deploy date to show.
 */

/** Frames delivered per second, measured with requestAnimationFrame. */
export function useFps(): number | null {
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    if (!window.requestAnimationFrame) return;
    let frame = 0;
    let frames = 0;
    let since: number | null = null;
    const tick = (now: number) => {
      if (since === null) since = now;
      else {
        frames += 1;
        const elapsed = now - since;
        if (elapsed >= 1_000) {
          // A long gap means the tab was in the background: discard it.
          if (elapsed < 2_000) setFps(Math.round((frames * 1_000) / elapsed));
          frames = 0;
          since = now;
        }
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return fps;
}

export function fpsTier(fps: number | null) {
  if (fps === null) return { tone: "", rating: "measuring" };
  if (fps >= 55) return { tone: "text-observatory-cyan", rating: "nominal" };
  if (fps >= 40) return { tone: "text-observatory-amber", rating: "degraded" };
  return { tone: "text-red-400", rating: "low" };
}

export interface NetworkEstimate extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

export function readConnection() {
  const estimate = (navigator as { connection?: NetworkEstimate }).connection;
  const value = (reading: number | undefined, unit: string) =>
    reading === undefined ? "Unavailable" : `~${reading} ${unit}`;
  return {
    online: navigator.onLine,
    rows: [
      ["Status", navigator.onLine ? "Online" : "Offline"],
      ["Protocol", window.location.protocol === "https:" ? "HTTPS" : "HTTP"],
      ["Network class", estimate?.effectiveType ?? "Unavailable"],
      ["Latency", value(estimate?.rtt, "ms")],
      ["Downlink", value(estimate?.downlink, "Mb/s")],
      ["Uplink", "Unavailable"],
    ],
  };
}

const clock = (total: number) =>
  [total / 3600, (total / 60) % 60, total % 60]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");

/** Label and value pairs, refreshed each second while mounted. */
export function useDiagnosticRows(extended: boolean): [string, string][] {
  const fps = useFps();
  const [, tick] = useState(0);
  const windows = useObservatoryStore((state) => state.windows);
  const chaosOff = useChaos((state) => state.off.length);

  useEffect(() => {
    const timer = window.setInterval(() => tick((n) => n + 1), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const open = windows.filter((item) => item.isOpen).length;
  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:";
  const rows: [string, string][] = [
    ["Session", clock(Math.floor(performance.now() / 1_000))],
    [
      "Frame rate",
      fps === null ? "Measuring" : `${fps} FPS, ${fpsTier(fps).rating}`,
    ],
    ["Connection", online ? `Online, ${secure ? "HTTPS" : "HTTP"}` : "Offline"],
    ["Windows", `${open} open`],
    [
      "Interface",
      chaosOff
        ? `${chaosOff} of ${CHAOS_COMPONENTS.length} components off`
        : "All components on",
    ],
  ];
  if (extended) {
    rows.push(
      ["Viewport", `${window.innerWidth}x${window.innerHeight}`],
      [
        "Motion",
        document.documentElement.dataset.motion === "reduced"
          ? "Reduced"
          : "Standard",
      ],
      ["Version", `v${packageJson.version}`],
    );
  }
  return rows;
}

function Rows({ extended }: { extended: boolean }) {
  const rows = useDiagnosticRows(extended);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {rows.map(([label, value]) => (
        <React.Fragment key={label}>
          <dt>{label}</dt>
          <dd className="text-right text-observatory-ink">{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

const NOTE = "Measured in this browser. Nothing here is a server reading.";

/** The five-line snapshot opened from the centre readout. */
export const SnapshotCard = React.forwardRef<HTMLElement>(
  function SnapshotCard(_props, ref) {
    return (
      <section
        ref={ref}
        role="dialog"
        aria-label="Session snapshot"
        className="absolute left-1/2 top-8 [@media(pointer:coarse)]:top-10 z-[1150] w-72 max-w-[calc(100vw-1rem)] -translate-x-1/2 space-y-2 rounded-xl border border-observatory-cyan/30 bg-observatory-elevated p-3 text-left shadow-2xl"
      >
        <Rows extended={false} />
        <p className="border-t border-white/10 pt-2 text-[10px]">{NOTE}</p>
      </section>
    );
  },
);

/** The diagnostics overlay the ⚙ toggle and the FPS readout switch on. */
export function DiagnosticsOverlay() {
  const ref = useRef<HTMLElement>(null);
  const { style, grip } = useMovablePanel("diagnostics", ref);
  return (
    <section
      ref={ref}
      role="region"
      aria-label="Diagnostics overlay"
      style={style}
      // Clear of the desktop icons by default; the grip moves it from there.
      className="fixed left-2 top-10 z-[960] w-64 space-y-2 rounded-lg border border-observatory-cyan/30 bg-observatory-surface/90 p-3 font-mono text-[11px] text-observatory-muted shadow-xl backdrop-blur sm:left-60"
    >
      <div className="flex items-center justify-between">
        <p className="uppercase tracking-wider text-observatory-cyan">
          Diagnostics
        </p>
        <MoveGrip label="diagnostics" grip={grip} />
      </div>
      <Rows extended />
      <p className="border-t border-white/10 pt-2 text-[10px]">{NOTE}</p>
    </section>
  );
}
