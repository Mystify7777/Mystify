"use client";

import React, { useEffect, useState, type CSSProperties } from "react";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { IDLE_MS, useIdle } from "./use-idle";

/**
 * Faint connection lines behind every mode. They are atmosphere, not data:
 * they depict no project, relationship or activity, carry no text, and are
 * hidden from assistive technology. One component serves all three modes; the
 * mode only sets how strongly it is felt (colour, line strength, how far the
 * breathing swings and how fast), in CSS, quietest first: Recruiter, then
 * Engineer, then Explorer. Only Explorer drifts: after a long idle its field
 * moves a few pixels and eases back at the next interaction. All motion is
 * CSS (opacity and transform only), and it stops with reduced motion and in a
 * hidden tab, and is simplified on phones; see globals.css and
 * docs/motion.md.
 */

// Lines run mostly toward the edges, where there is no content to read over.
const LAYERS: readonly {
  cycle: string;
  delay: string;
  lines: readonly (readonly [number, number, number, number])[];
  nodes: readonly (readonly [number, number])[];
}[] = [
  {
    cycle: "5s",
    delay: "0s",
    lines: [
      [420, 230, 590, 130],
      [590, 130, 760, 250],
      [590, 130, 640, 50],
    ],
    nodes: [
      [420, 230],
      [590, 130],
      [760, 250],
      [640, 50],
    ],
  },
  {
    cycle: "6.5s",
    delay: "-2.4s",
    lines: [
      [1180, 170, 1330, 290],
      [1330, 290, 1470, 190],
      [1330, 290, 1270, 450],
    ],
    nodes: [
      [1180, 170],
      [1330, 290],
      [1470, 190],
      [1270, 450],
    ],
  },
  {
    cycle: "4.5s",
    delay: "-1.1s",
    lines: [
      [250, 640, 430, 590],
      [430, 590, 610, 680],
      [1050, 660, 1210, 600],
    ],
    nodes: [
      [250, 640],
      [430, 590],
      [610, 680],
      [1050, 660],
      [1210, 600],
    ],
  },
];

/** Only Explorer drifts. The others breathe and otherwise stay put. */
const DRIFTS: Record<ObservatoryMode, boolean> = {
  recruiter: false,
  explorer: true,
  engineer: false,
};

function Geometry({ mode, idleMs }: { mode: ObservatoryMode; idleMs: number }) {
  const drifts = DRIFTS[mode];
  const idle = useIdle(idleMs, drifts);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const read = () => setHidden(document.hidden);
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="ambient-geometry"
      data-mode={mode}
      data-drift={drifts}
      data-idle={idle}
      data-paused={hidden}
    >
      <div className="ambient-drift">
        {LAYERS.map((layer, index) => (
          <svg
            key={index}
            className="ambient-breathe"
            data-layer={index + 1}
            style={
              {
                "--breath": layer.cycle,
                "--breath-delay": layer.delay,
              } as CSSProperties
            }
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMidYMid slice"
            focusable="false"
          >
            <g
              stroke="currentColor"
              strokeWidth={1}
              style={{ strokeOpacity: "var(--ambient-line)" }}
            >
              {layer.lines.map(([x1, y1, x2, y2]) => (
                <line
                  key={`${x1}-${y1}-${x2}-${y2}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
            <g
              fill="currentColor"
              style={{ fillOpacity: "var(--ambient-node)" }}
            >
              {layer.nodes.map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r={2.5} />
              ))}
            </g>
          </svg>
        ))}
      </div>
    </div>
  );
}

export function AmbientGeometry({
  mode,
  idleMs = IDLE_MS,
}: {
  mode: ObservatoryMode | null;
  idleMs?: number;
}) {
  return mode ? <Geometry mode={mode} idleMs={idleMs} /> : null;
}
