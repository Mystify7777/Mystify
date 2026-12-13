import React from "react";
import { motion } from "framer-motion";
import type { BootMode } from "./content";

/**
 * Decoration only. Neither drawing depicts real data, so both are hidden from
 * assistive technology and neither carries labels, numbers or claims.
 */

// Explorer: a small constellation, drawn point to point.
const NODES = [
  [30, 96],
  [78, 40],
  [128, 78],
  [176, 28],
  [214, 92],
  [120, 124],
] as const;
const EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [2, 4],
  [2, 5],
  [0, 5],
] as const;

// Recruiter: three entries in a list, each a marker and a line.
const ENTRIES = [
  [30, 150],
  [30, 190],
  [30, 120],
] as const;

// Engineer: five rungs, the same count as the Engine Room's inspection ladder.
const RUNGS = [
  [24, 216],
  [24, 188],
  [24, 164],
  [24, 140],
  [24, 112],
] as const;

export function BootMotif({
  mode,
  animate,
}: {
  mode: BootMode;
  animate: boolean;
}) {
  const at = (index: number) => (animate ? index * 0.12 : 0);
  const time = animate ? 0.5 : 0;
  return (
    <svg
      viewBox="0 0 240 150"
      aria-hidden="true"
      focusable="false"
      className="mx-auto h-auto max-h-[32svh] w-full max-w-xs overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      {mode === "recruiter" ? (
        <>
          {ENTRIES.map(([x1, x2], index) => {
            const y = 36 + index * 38;
            return (
              <React.Fragment key={y}>
                <motion.circle
                  cx={x1}
                  cy={y}
                  r={5}
                  fill="currentColor"
                  initial={{ opacity: animate ? 0 : 1 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: at(index * 2) }}
                />
                <motion.line
                  x1={x1 + 16}
                  x2={x2 + 30}
                  y1={y}
                  y2={y}
                  opacity={0.65 - index * 0.12}
                  initial={{ pathLength: animate ? 0 : 1 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: time, delay: at(index * 2 + 1) }}
                />
              </React.Fragment>
            );
          })}
        </>
      ) : mode === "explorer" ? (
        <>
          {EDGES.map(([from, to], index) => (
            <motion.line
              key={`${from}-${to}`}
              x1={NODES[from][0]}
              y1={NODES[from][1]}
              x2={NODES[to][0]}
              y2={NODES[to][1]}
              opacity={0.55}
              initial={{ pathLength: animate ? 0 : 1 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: time, delay: at(index) }}
            />
          ))}
          {NODES.map(([x, y], index) => (
            <motion.circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={index === 2 ? 6 : 4}
              fill="currentColor"
              initial={{ opacity: animate ? 0 : 1 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: at(index) }}
            />
          ))}
        </>
      ) : (
        <>
          {RUNGS.map(([x1, x2], index) => (
            <motion.line
              key={x2}
              x1={x1}
              x2={x2}
              y1={20 + index * 26}
              y2={20 + index * 26}
              opacity={0.45 + index * 0.1}
              initial={{ pathLength: animate ? 0 : 1 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: time, delay: at(index) }}
            />
          ))}
          <motion.line
            x1={24}
            x2={24}
            y1={8}
            y2={142}
            opacity={0.7}
            initial={{ pathLength: animate ? 0 : 1 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: animate ? 0.7 : 0 }}
          />
        </>
      )}
    </svg>
  );
}
