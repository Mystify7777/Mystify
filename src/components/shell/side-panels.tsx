"use client";

import React, { useEffect, useState } from "react";
import { useSessionTime } from "@/components/shell/session";
import { useObservatoryStore } from "@/state/use-observatory-store";

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-white/10 bg-observatory-panel/80 p-3 font-mono text-[11px] text-observatory-muted"
    >
      <button
        type="button"
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded uppercase tracking-wider text-observatory-ink focus-visible:outline focus-visible:outline-1"
        onClick={() => setOpen((value) => !value)}
      >
        {title}
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open ? <div className="mt-2 space-y-1.5">{children}</div> : null}
    </section>
  );
}

function Reading({ label, value }: { label: string; value: string | number }) {
  return (
    <p className="flex justify-between gap-2">
      <span>{label}</span>
      <span className="text-observatory-ink">{value}</span>
    </p>
  );
}

/** Left column: honest stand-ins for the wireframe's status and monitor. */
export function SystemPanels({ startedAt }: { startedAt: number | null }) {
  const openWindows = useObservatoryStore(
    (state) => state.windows.filter((window) => window.isOpen).length,
  );
  const sessionTime = useSessionTime(startedAt);
  const [viewport, setViewport] = useState("--");
  const [motion, setMotion] = useState("--");

  useEffect(() => {
    const read = () => {
      setViewport(`${window.innerWidth}×${window.innerHeight}`);
      setMotion(
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
          ? "Reduced"
          : "Standard",
      );
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);

  return (
    <>
      <Panel title="System status">
        <p className="text-observatory-ink">Interface ready</p>
        <p>Static portfolio. No live service monitoring.</p>
      </Panel>
      <Panel title="Session monitor">
        <Reading label="Time here" value={sessionTime} />
        <Reading label="Open windows" value={openWindows} />
        <Reading label="Viewport" value={viewport} />
        <Reading label="Motion" value={motion} />
        <p>Read from this browser only. Not hardware telemetry.</p>
      </Panel>
    </>
  );
}

/** Right column: fixed suggestions, not tracked tasks. */
export function RoutePanel({ onOpenProjects }: { onOpenProjects: () => void }) {
  const link =
    "block w-full rounded py-1 text-left hover:text-observatory-amber focus-visible:outline focus-visible:outline-1";

  return (
    <Panel title="Suggested route">
      <button type="button" className={link} onClick={onOpenProjects}>
        Review the projects →
      </button>
      <a className={link} href="/resume.pdf" target="_blank" rel="noreferrer">
        Read the resume →
      </a>
    </Panel>
  );
}
