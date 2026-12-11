"use client";

import React, { useEffect, useState } from "react";

export const ICON_BUTTON =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-white/5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1";

/** For a control in the design whose feature does not exist yet. */
const UNAVAILABLE =
  "h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed border-white/10 opacity-60 focus-visible:outline focus-visible:outline-1";

export function WeatherReadout() {
  return (
    <span
      className="hidden whitespace-nowrap px-1 xl:inline"
      title="No weather source is configured yet"
    >
      Weather unavailable
    </span>
  );
}

/** Four discovery slots. Nothing records discoveries yet, so none can fill. */
export function DiscoveryIndicator() {
  return (
    <span
      role="img"
      aria-label="Discoveries: not tracked yet"
      className="hidden items-center gap-0.5 px-1 md:flex"
    >
      {[0, 1, 2, 3].map((slot) => (
        <span
          key={slot}
          className="h-1.5 w-1.5 rounded-full border border-dashed border-current"
        />
      ))}
    </span>
  );
}

/** Ambient presence only: not a status, no tooltip, no action. */
export function ObservatoryPulse() {
  return (
    <span
      aria-hidden="true"
      data-testid="observatory-pulse"
      className="hidden h-1.5 w-1.5 rounded-full bg-observatory-violet/50 motion-safe:animate-pulse md:block"
    />
  );
}

export function MotionToggle({
  reduced,
  system,
  onToggle,
}: {
  reduced: boolean;
  system: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Reduce motion"
      aria-pressed={reduced}
      aria-disabled={system || undefined}
      title={
        system
          ? "Your system asks for reduced motion"
          : reduced
            ? "Motion reduced"
            : "Full motion"
      }
      className={`${ICON_BUTTON} hidden min-[500px]:flex`}
      onClick={onToggle}
    >
      <span aria-hidden="true">{reduced ? "—" : "∿"}</span>
    </button>
  );
}

export function DebugToggle() {
  return (
    <button
      type="button"
      aria-label="Diagnostics overlay (not built yet)"
      aria-disabled="true"
      title="Diagnostics overlay isn't built yet"
      className={`${UNAVAILABLE} hidden md:flex`}
    >
      <span aria-hidden="true">⚙</span>
    </button>
  );
}

/** Frames delivered per second, measured with requestAnimationFrame. */
export function FpsCounter() {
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

  const tone =
    fps === null
      ? ""
      : fps >= 55
        ? "text-observatory-cyan"
        : fps >= 40
          ? "text-observatory-amber"
          : "text-red-400";
  const rating =
    fps === null
      ? "measuring"
      : fps >= 55
        ? "nominal"
        : fps >= 40
          ? "degraded"
          : "low";

  return (
    <span
      aria-label={`Frame rate: ${fps === null ? "measuring" : `${fps} FPS, ${rating}`}`}
      title="Frames your browser delivered in the last second. The cause of a drop isn't measured."
      className={`hidden whitespace-nowrap px-1 lg:inline ${tone}`}
    >
      FPS {fps ?? "--"}
    </span>
  );
}

interface NetworkEstimate extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

function readConnection() {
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

/** Only what the browser reports. No network name or IP address is read. */
export function ConnectivityIndicator() {
  const [reading, setReading] = useState<ReturnType<
    typeof readConnection
  > | null>(null);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const read = () => setReading(readConnection());
    const estimate = (navigator as { connection?: NetworkEstimate }).connection;
    read();
    window.addEventListener("online", read);
    window.addEventListener("offline", read);
    estimate?.addEventListener("change", read);
    return () => {
      window.removeEventListener("online", read);
      window.removeEventListener("offline", read);
      estimate?.removeEventListener("change", read);
    };
  }, []);

  const open = (hovered || pinned) && reading !== null;
  const status = !reading ? "checking" : reading.online ? "online" : "offline";
  const close = () => {
    setHovered(false);
    setPinned(false);
  };

  return (
    <div
      className="hidden sm:block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Connection: ${status}`}
        className={ICON_BUTTON}
        onClick={() => setPinned((value) => !value)}
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            status === "online"
              ? "bg-observatory-cyan"
              : status === "offline"
                ? "bg-observatory-chaos"
                : "border border-current"
          }`}
        />
      </button>
      {open ? (
        <dl
          aria-label="Connection details"
          className="absolute right-2 top-8 z-[1150] grid w-60 grid-cols-2 gap-1 rounded-xl border border-white/10 bg-observatory-elevated p-3 shadow-2xl"
        >
          {reading.rows.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt>{label}</dt>
              <dd className="text-right text-observatory-ink">{value}</dd>
            </React.Fragment>
          ))}
          <p className="col-span-2 pt-1">
            Estimates come from your browser, not a speed test.
          </p>
        </dl>
      ) : null}
    </div>
  );
}
