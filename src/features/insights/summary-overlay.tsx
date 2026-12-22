"use client";

import { useEffect, useState, useMemo } from "react";
import type { PublicSummary } from "@mystify/insights/dashboard";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useShellCommand } from "@/components/shell/use-shell-command";

import type { CommandAction } from "@/components/shell/types";

function Summary({ close }: { close: () => void }) {
  const [data, setData] = useState<PublicSummary | null | "loading" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let current = true;
    fetch("/api/insights/summary", {
      credentials: "omit",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const { summary } = await response.json();
        if (current) setData(summary);
      })
      .catch(() => {
        if (current) setData("error");
      });
    return () => {
      current = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  const button =
    "min-h-11 rounded-lg border border-white/15 px-5 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan";
  return (
    <ModalOverlay title="Visitor insights" onClose={close}>
      <p className="mb-5 font-mono text-xs text-observatory-muted">
        Last 30 days · Opted-in visits
      </p>
      <div
        aria-live="polite"
        className="rounded-xl border border-white/10 bg-observatory-surface p-4 text-left"
      >
        {data === "loading" ? (
          <p>Loading the summary…</p>
        ) : data === "error" ? (
          <>
            <p>The summary is unavailable right now.</p>
            <button
              className={button + " mt-3"}
              onClick={() => {
                setData("loading");
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          </>
        ) : !data ? (
          <>
            <p className="mb-2 font-medium">Waiting for more visits</p>
            <p className="leading-6 text-observatory-muted">
              The summary appears once at least 10 different browsers have
              shared activity. Small groups stay private.
            </p>
          </>
        ) : (
          <dl className="space-y-4">
            <div className="flex items-baseline justify-between">
              <dt>Visits</dt>
              <dd className="font-mono text-lg text-observatory-cyan">
                ≈ {data.visits.toLocaleString()}
              </dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt>Average active time</dt>
              <dd className="font-mono text-lg">
                {data.seconds === 0
                  ? "< 15s"
                  : "≈ " +
                    Math.floor(data.seconds / 60) +
                    "m " +
                    (data.seconds % 60) +
                    "s"}
              </dd>
            </div>
            {data.leadingMode && (
              <div className="flex items-baseline justify-between">
                <dt>Most active time</dt>
                <dd className="capitalize text-observatory-amber">
                  {data.leadingMode}
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>
      <p className="mt-4 text-xs leading-5 text-observatory-muted">
        Figures are rounded. Feedback and individual visits stay private.
      </p>
      <button data-autofocus className={button + " mt-4"} onClick={close}>
        Close
      </button>
    </ModalOverlay>
  );
}

export function SummaryCommand({
  onChange,
  open,
}: {
  open: boolean;
  onChange: (open: boolean) => void;
}) {
  const command = useMemo<CommandAction>(
    () => ({
      id: "shell.visitor-insights",
      label: "Visitor insights",
      description: "View a rounded summary of portfolio activity.",
      keywords: ["analytics", "dashboard", "stats", "diagnostics", "traffic"],
      terminal: {
        name: "insights",
        usage: "insights",
        description: "show visitor insights",
        modes: ["explorer", "engineer"],
      },
      execute: () => onChange(true),
    }),
    [onChange],
  );
  useShellCommand(command);
  return open ? <Summary close={() => onChange(false)} /> : null;
}
