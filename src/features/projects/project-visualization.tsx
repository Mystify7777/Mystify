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

// Phones get their own geometry. Scaling the wide drawing down to a 390px
// screen leaves its labels at about 5px, so this one is drawn near 1:1: the
// project on top, its connections in two columns off a central spine.
const NARROW_WIDTH = 320;
const NARROW_CX = NARROW_WIDTH / 2;
const NARROW_FIRST_ROW = 92;
const NARROW_ROW_GAP = 40;

interface ProjectVisualizationViewProps {
  visualization: ProjectVisualization;
  mode: ObservatoryMode;
}

function NarrowDrawing({ visualization, mode }: ProjectVisualizationViewProps) {
  const accent = MODE_ACCENT[mode];
  const { nodes, center } = visualization;
  const rowY = (index: number) =>
    NARROW_FIRST_ROW + Math.floor(index / 2) * NARROW_ROW_GAP;
  const lastRowY = rowY(nodes.length - 1);

  return (
    <svg
      data-layout="narrow"
      viewBox={`0 0 ${NARROW_WIDTH} ${lastRowY + 24}`}
      aria-hidden="true"
      className="mx-auto block h-auto w-full max-w-[360px] sm:hidden"
    >
      <line
        x1={NARROW_CX}
        y1={62}
        x2={NARROW_CX}
        y2={lastRowY}
        className="stroke-white/15"
      />
      <circle
        cx={NARROW_CX}
        cy={24}
        r={18}
        className={`fill-observatory-panel ${accent.stroke}`}
        strokeWidth={1.5}
      />
      <text
        x={NARROW_CX}
        y={57}
        textAnchor="middle"
        className="fill-observatory-ink text-[13px]"
      >
        {center.label}
      </text>

      {nodes.map((node, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const y = rowY(index);
        const textX = NARROW_CX + side * 22;

        return (
          <g key={node.id}>
            <line
              x1={NARROW_CX}
              y1={y}
              x2={NARROW_CX + side * 14}
              y2={y}
              className="stroke-white/15"
            />
            <circle
              cx={NARROW_CX + side * 14}
              cy={y}
              r={4}
              className={accent.fill}
              opacity={0.85}
            />
            <text
              y={y}
              textAnchor={side < 0 ? "end" : "start"}
              className="fill-observatory-ink text-[12px]"
            >
              <tspan x={textX}>{node.label}</tspan>
              <tspan
                x={textX}
                dy={13}
                className="fill-observatory-muted font-mono text-[10px]"
              >
                {node.tag}
              </tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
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
        <>
          <svg
            data-layout="wide"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            aria-hidden="true"
            className="hidden h-auto w-full sm:block"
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
              const anchor =
                cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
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
          <NarrowDrawing visualization={visualization} mode={mode} />
        </>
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
