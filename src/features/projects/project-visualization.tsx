import React from "react";
import { MODE_ACCENT } from "@/features/projects/accent";
import type { ProjectVisualization } from "@/features/projects/visualization";
import type { ObservatoryMode } from "@/state/use-observatory-store";

const WIDTH = 640;
const HEIGHT = 280;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const RX = 235;
const RY = 92;

interface ProjectVisualizationViewProps {
  visualization: ProjectVisualization;
  mode: ObservatoryMode;
}

/**
 * Primary visualization. The lens (summary / constellation / structure) is
 * chosen by mode upstream; this component only draws what the model contains.
 * The drawing is decorative, so the same content is exposed as a text list;
 * for the Structure lens that list is visible and carries registry ids, which
 * are too long to place legibly inside the drawing.
 */
export function ProjectVisualizationView({
  visualization,
  mode,
}: ProjectVisualizationViewProps) {
  const accent = MODE_ACCENT[mode];
  const { nodes, center, caption, hiddenCount } = visualization;

  const placed = nodes.map((node, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / nodes.length;
    return {
      node,
      x: CX + RX * Math.cos(angle),
      y: CY + RY * Math.sin(angle),
      cos: Math.cos(angle),
    };
  });

  return (
    <figure data-lens={visualization.lens}>
      {nodes.length === 0 ? (
        <p className="text-sm text-observatory-muted">
          No connections have been recorded for this project yet.
        </p>
      ) : (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          aria-hidden="true"
          className="h-auto w-full"
        >
          {placed.map(({ node, x, y }) => (
            <line
              key={`edge-${node.id}`}
              x1={CX}
              y1={CY}
              x2={x}
              y2={y}
              className="stroke-white/15"
              strokeWidth={1}
            />
          ))}

          <circle
            cx={CX}
            cy={CY}
            r={20}
            className={`fill-observatory-panel ${accent.stroke}`}
            strokeWidth={1.5}
          />
          <text
            x={CX}
            y={CY + 38}
            textAnchor="middle"
            className="fill-observatory-ink text-[12px]"
          >
            {center.label}
          </text>

          {placed.map(({ node, x, y, cos }) => {
            const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
            const dx = anchor === "start" ? 10 : anchor === "end" ? -10 : 0;
            const dy = anchor === "middle" ? (y < CY ? -22 : 20) : 0;

            return (
              <g key={node.id}>
                <circle
                  cx={x}
                  cy={y}
                  r={4.5}
                  className={accent.fill}
                  opacity={0.85}
                />
                <text
                  x={x + dx}
                  y={y + dy}
                  textAnchor={anchor}
                  className="fill-observatory-ink text-[11px]"
                >
                  <tspan x={x + dx}>{node.label}</tspan>
                  <tspan
                    x={x + dx}
                    dy={12}
                    className="fill-observatory-muted font-mono text-[9px]"
                  >
                    {node.tag}
                  </tspan>
                </text>
              </g>
            );
          })}
        </svg>
      )}

      <figcaption className="mt-2 font-mono text-[11px] text-observatory-muted">
        {caption}
        {hiddenCount > 0 ? ` · ${hiddenCount} more recorded` : ""}
      </figcaption>

      <ul
        className={
          visualization.lens === "structure"
            ? "mt-3 grid gap-x-6 gap-y-1 font-mono text-[10px] text-observatory-muted sm:grid-cols-2"
            : "sr-only"
        }
      >
        {nodes.map((node) => (
          <li key={node.id}>
            {node.tag}: {node.label}
            {node.detail ? `, ${node.detail}` : ""}
            {node.identifier ? (
              <span className={`ml-2 ${accent.text}`}>{node.identifier}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </figure>
  );
}
