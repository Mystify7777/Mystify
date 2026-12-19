"use client";

import React, { useEffect, useState } from "react";
import {
  fpsTier,
  readConnection,
  useFps,
  type NetworkEstimate,
} from "@/components/shell/diagnostics";

export const ICON_BUTTON =
  "flex h-7 w-7 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-11 shrink-0 items-center justify-center rounded-md hover:bg-white/5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1";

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

export function DebugToggle({
  active,
  onToggle,
}: {
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Diagnostics overlay"
      aria-pressed={active}
      title="Toggle diagnostics overlay"
      className={`${ICON_BUTTON} hidden md:flex ${
        active
          ? "border border-observatory-cyan/60 bg-observatory-cyan/20 text-observatory-cyan"
          : "opacity-60 hover:opacity-100"
      }`}
      onClick={onToggle}
    >
      <span aria-hidden="true">⚙</span>
    </button>
  );
}

/** Frames delivered per second. Opens the diagnostics overlay when clicked. */
export function FpsCounter({
  pressed,
  onToggle,
}: {
  pressed: boolean;
  onToggle: () => void;
}) {
  const fps = useFps();
  const { tone, rating } = fpsTier(fps);

  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={`Frame rate: ${fps === null ? "measuring" : `${fps} FPS, ${rating}`}. Toggle diagnostics overlay`}
      title="Frames your browser delivered in the last second. The cause of a drop isn't measured."
      className={`hidden h-7 [@media(pointer:coarse)]:h-10 whitespace-nowrap rounded px-1 hover:bg-white/5 focus-visible:outline focus-visible:outline-1 lg:inline ${tone}`}
      onClick={onToggle}
    >
      FPS {fps ?? "--"}
    </button>
  );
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
          className="absolute right-2 top-8 [@media(pointer:coarse)]:top-10 z-[1150] grid w-60 grid-cols-2 gap-1 rounded-xl border border-white/10 bg-observatory-elevated p-3 shadow-2xl"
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
