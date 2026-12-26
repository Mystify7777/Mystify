"use client";

import React, { useRef, useState } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import {
  ACCENT,
  CHIP_BASE,
  CHIP_OFF,
  CHIP_ON,
  FOCUS,
  TRANSITION,
} from "@/features/explorer/explorer-styles";
import { useElementWidth } from "@/features/explorer/use-element-width";
import { openProjectInShell } from "@/features/projects/open-in-shell";
import { describeNode } from "@/features/observatory-index/describe";
import type {
  Connection,
  IndexNode,
  NodeId,
} from "@/features/observatory-index/types";
import {
  connectionsOf,
  getNode,
  getWorld,
  neighbours,
  nodesInSector,
} from "@/features/observatory-index/world";
import {
  catalogueNode,
  DISCOVERIES,
  useDiscovery,
} from "@/features/observatory-index/discovery";
import {
  Extensions,
  openPath,
  RecentTraces,
} from "@/features/observatory-index/traces";
import { useObservatoryStore } from "@/state/use-observatory-store";

/** Below this the map becomes a list by sector: labels would collide. */
const MAP_FROM = 720;

/** Line style carries the kind, so it never depends on colour. */
const DASH: Record<Connection["kind"], string | undefined> = {
  version: undefined,
  investigates: "8 5",
  technology: "2 5",
};

function reason(connection: Connection): string {
  if (connection.basis.type === "shared-technologies")
    return `Shares ${connection.basis.technologies.join(", ")}`;
  return connection.kind === "version"
    ? "Recorded version link"
    : "Engine Room investigation";
}

const title = (node: IndexNode) => describeNode(node)?.title ?? node.id;

export function IndexApp({ intent, navigate }: Partial<AppProps> = {}) {
  const world = getWorld();
  const [selectedId, setSelectedId] = useState<NodeId | null>(
    intent?.view ?? null,
  );
  const { catalogued } = useDiscovery();
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(rootRef);
  const asList = width !== null && width < MAP_FROM;

  const selected = selectedId ? getNode(world, selectedId) : undefined;
  const linked = new Set(
    selected ? neighbours(world, selected.id).map((n) => n.node.id) : [],
  );
  // Technology overlap is dense, so those lines appear only for a selection.
  const lines = world.connections.filter(
    (c) =>
      c.kind !== "technology" ||
      c.from === selected?.id ||
      c.to === selected?.id,
  );

  const select = (id: NodeId) => {
    setSelectedId(id);
    navigate?.({ view: id });
    requestAnimationFrame(() => {
      const panel = rootRef.current?.querySelector<HTMLElement>(
        "[data-index-detail]",
      );
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView?.({ block: "nearest" });
    });
  };

  const nodeButton = (node: IndexNode) => {
    const isSelected = node.id === selected?.id;
    const isLinked = linked.has(node.id);
    return (
      <button
        type="button"
        data-index-node={node.id}
        aria-pressed={isSelected}
        onClick={() => select(node.id)}
        className={`min-h-11 rounded-lg border bg-observatory-panel px-2 py-1 text-xs text-observatory-ink ${TRANSITION} ${FOCUS} ${
          isSelected
            ? `${ACCENT.border} font-semibold ring-2 ring-observatory-violet`
            : isLinked
              ? ACCENT.border
              : "border-white/10 hover:bg-white/5"
        }`}
      >
        {catalogued.includes(node.id) ? (
          <>
            <span aria-hidden="true">✓ </span>
            <span className="sr-only">Opened: </span>
          </>
        ) : null}
        {title(node)}
        {isLinked ? <span className="sr-only">, connected</span> : null}
      </button>
    );
  };

  return (
    <div ref={rootRef} className="space-y-4 text-observatory-ink">
      <header>
        <h1 className="text-base font-semibold">Observatory Index</h1>
        <p className="mt-0.5 text-xs text-observatory-muted">
          Choose a node to see what it connects to and why. ✓ marks what you
          have opened.
          {asList
            ? ""
            : " Solid lines are versions, dashed are investigations, dotted are shared technologies."}
        </p>
      </header>

      {asList ? (
        world.sectors.map((sector) => (
          <section key={sector.id} className="space-y-2">
            <h2 className={`text-sm font-semibold ${ACCENT.text}`}>
              {sector.name}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {nodesInSector(world, sector.id).map((node) => (
                <li key={node.id}>{nodeButton(node)}</li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <div
          data-index-map
          className="relative h-[35rem] rounded-xl border border-white/10"
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full stroke-observatory-violet"
          >
            {lines.map((c) => {
              const from = getNode(world, c.from)!.position;
              const to = getNode(world, c.to)!.position;
              return (
                <line
                  key={c.id}
                  data-index-line={c.kind}
                  x1={`${from.x * 100}%`}
                  y1={`${from.y * 100}%`}
                  x2={`${to.x * 100}%`}
                  y2={`${to.y * 100}%`}
                  strokeWidth={1.5}
                  strokeDasharray={DASH[c.kind]}
                  opacity={
                    !selected || c.from === selected.id || c.to === selected.id
                      ? 0.8
                      : 0.2
                  }
                />
              );
            })}
          </svg>
          {world.sectors.map((sector) => (
            <h2
              key={sector.id}
              className={`absolute -translate-x-1/2 text-xs font-semibold ${ACCENT.text}`}
              style={{
                left: `${sector.anchor.x * 100}%`,
                top: `${sector.anchor.y * 100}%`,
              }}
            >
              {sector.name}
            </h2>
          ))}
          {world.nodes.map((node) => (
            <div
              key={node.id}
              className="absolute w-28 -translate-x-1/2 -translate-y-1/2 text-center"
              style={{
                left: `${node.position.x * 100}%`,
                top: `${node.position.y * 100}%`,
              }}
            >
              {nodeButton(node)}
            </div>
          ))}
        </div>
      )}

      <div>
        {selected ? <Inspector node={selected} onSelect={select} /> : null}
      </div>

      <RecentTraces />
      <Extensions />
    </div>
  );
}

function Inspector({
  node,
  onSelect,
}: {
  node: IndexNode;
  onSelect: (id: NodeId) => void;
}) {
  const world = getWorld();
  const description = describeNode(node);
  const commands = useObservatoryStore((state) => state.commands);
  const action = `${CHIP_BASE} ${CHIP_ON}`;
  const path = DISCOVERIES.find((d) =>
    (d.nodes as readonly string[]).includes(node.id),
  );

  return (
    <section
      data-index-detail=""
      tabIndex={-1}
      aria-label={`About ${title(node)}`}
      className={`space-y-3 rounded-xl border bg-observatory-panel p-4 ${ACCENT.border}`}
    >
      <h2 className="text-lg font-semibold">{title(node)}</h2>
      <p className="text-sm leading-6">{description?.summary}</p>

      {node.ref.kind === "project" ? (
        <button
          type="button"
          className={action}
          onClick={() => {
            if (node.ref.kind !== "project") return;
            catalogueNode(node.id);
            openProjectInShell(node.ref.projectId);
          }}
        >
          Open full project
        </button>
      ) : null}

      {path ? (
        <button type="button" className={action} onClick={() => openPath(path)}>
          Open evolution path: {path.title}
        </button>
      ) : null}

      {connectionsOf(world, node.id).length === 0 ? (
        <p className="text-xs text-observatory-muted">
          No connections are recorded.
        </p>
      ) : (
        <ul className="space-y-2">
          {neighbours(world, node.id).map(({ node: other, connection }) => {
            const inspect =
              node.ref.kind === "feature" && other.ref.kind === "project"
                ? commands.find(
                    (c) =>
                      other.ref.kind === "project" &&
                      c.id === `projects.inspect.${other.ref.projectId}`,
                  )
                : undefined;
            return (
              <li key={connection.id} className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSelect(other.id)}
                  className={`${CHIP_BASE} ${CHIP_OFF}`}
                >
                  {title(other)}: {reason(connection)}
                </button>
                {inspect ? (
                  <button
                    type="button"
                    className={action}
                    onClick={() => inspect.execute()}
                  >
                    Inspect in Engineer mode
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
