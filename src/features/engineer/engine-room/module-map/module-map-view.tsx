"use client";

import React, { useMemo, useState } from "react";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { choice, focus } from "../styles";
import { layoutColumns } from "./layout";
import { citedModuleIds, moduleUrl } from "./registry";
import type { ModuleMap, ModuleNode } from "./types";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export function ModuleMapView({
  map,
  citedHrefs = [],
}: {
  map: ModuleMap;
  /** GitHub links the open investigation step cites; the files among them are outlined. */
  citedHrefs?: string[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const [asking, setAsking] = useState<ModuleNode | null>(null);

  const cited = useMemo(
    () => citedModuleIds(map, citedHrefs),
    [map, citedHrefs],
  );
  const { placed, lanes } = useMemo(() => layoutColumns(map), [map]);
  const at = useMemo(
    () => new Map(placed.map((item) => [item.id, item])),
    [placed],
  );

  const { byId, uses, usedBy, mostUsed } = useMemo(() => {
    const byId = new Map(map.modules.map((item) => [item.id, item]));
    const uses = new Map<string, string[]>();
    const usedBy = new Map<string, string[]>();
    for (const { from, to } of map.links) {
      uses.set(from, [...(uses.get(from) ?? []), to]);
      usedBy.set(to, [...(usedBy.get(to) ?? []), from]);
    }
    const top = Math.max(
      ...map.modules.map((m) => usedBy.get(m.id)?.length ?? 0),
    );
    const mostUsed = map.modules.filter(
      (m) => (usedBy.get(m.id)?.length ?? 0) === top,
    );
    return { byId, uses, usedBy, mostUsed };
  }, [map]);

  const unit = map.unit ?? "file";
  const nameOf = (item: ModuleNode) => item.label ?? item.file;
  const fileOf = (id: string) => {
    const item = byId.get(id);
    return item ? nameOf(item) : id;
  };
  const files = (ids: string[] | undefined) =>
    ids?.length ? ids.map(fileOf).join(", ") : `none of these ${unit}s`;

  const current = active ? byId.get(active) : undefined;
  const related = (id: string) =>
    active !== null &&
    (id === active ||
      uses.get(active)?.includes(id) ||
      usedBy.get(active)?.includes(id));

  const summary = (id: string) =>
    `Uses ${files(uses.get(id))}. Used by ${files(usedBy.get(id))}.`;

  return (
    <section
      aria-label="Module map"
      data-module-map={map.projectId}
      className="space-y-3"
    >
      <div>
        <h3 className="font-medium">Module map</h3>
        <p className="text-xs text-observatory-muted">
          The {plural(map.modules.length, unit)} of {map.scope}, and which use
          which. Read left to right: each {unit} uses the {unit}s in the columns
          to its right. {plural(map.links.length, "link")}, each a reference
          read from the code at {map.revision.slice(0, 7)}.
        </p>
      </div>

      <div
        data-module-map-graph
        // 2.75rem a lane keeps neighbouring nodes apart.
        style={{ height: `${lanes * 2.75}rem` }}
        className="relative hidden w-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] md:block"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {map.links.map((link) => {
            const a = at.get(link.from)!;
            const b = at.get(link.to)!;
            const bend = (b.x - a.x) / 2;
            const outgoing = active === link.from;
            const incoming = active === link.to;
            return (
              <path
                key={`${link.from}>${link.to}`}
                data-link={`${link.from}>${link.to}`}
                data-direction={
                  outgoing ? "uses" : incoming ? "used-by" : undefined
                }
                d={`M ${a.x} ${a.y} C ${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}`}
                fill="none"
                strokeDasharray={link.via ? "1.5 1.5" : undefined}
                vectorEffect="non-scaling-stroke"
                strokeWidth={outgoing || incoming ? 2 : 1}
                className={
                  outgoing
                    ? "stroke-observatory-cyan"
                    : incoming
                      ? "stroke-observatory-amber"
                      : active
                        ? "stroke-white/5"
                        : "stroke-white/20"
                }
              />
            );
          })}
        </svg>

        {map.modules.map((item) => {
          const { x, y } = at.get(item.id)!;
          return (
            <button
              key={item.id}
              type="button"
              data-module={item.id}
              data-cited={cited.has(item.id) ? "true" : undefined}
              data-column={at.get(item.id)!.column}
              aria-label={item.file}
              style={{ left: `${x}%`, top: `${y}%` }}
              onMouseEnter={() => setActive(item.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(item.id)}
              onBlur={() => setActive(null)}
              onClick={() => setAsking(item)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md border bg-observatory-elevated px-2 py-1 font-mono text-[11px] transition-opacity duration-observatory ${focus} ${
                cited.has(item.id)
                  ? "outline outline-2 outline-offset-2 outline-white/50"
                  : ""
              } ${
                active === item.id
                  ? "border-observatory-cyan text-observatory-ink"
                  : related(item.id)
                    ? "border-white/40 text-observatory-ink"
                    : active
                      ? "border-white/10 text-observatory-muted opacity-50"
                      : "border-white/20 text-observatory-ink"
              }`}
            >
              {item.label ??
                item.file
                  .split("/")
                  .pop()!
                  .replace(/\.[^.]+$/, "")}
              {cited.has(item.id) && (
                <span className="sr-only"> (cited by the open step)</span>
              )}
            </button>
          );
        })}
      </div>

      <div
        data-module-map-panel
        aria-live="polite"
        className="hidden min-h-[4.5rem] rounded-observatory border border-white/10 p-3 text-sm md:block"
      >
        {current ? (
          <>
            <p className="font-mono text-xs text-observatory-cyan">
              {current.file}
            </p>
            <p>{current.description}</p>
            <p className="mt-1 text-xs text-observatory-muted">
              {summary(current.id)}
            </p>
          </>
        ) : (
          <p className="text-observatory-muted">
            Point at or focus a module to see what it does. Its lines turn{" "}
            <span className="text-observatory-cyan">cyan</span> for what it uses
            and <span className="text-observatory-amber">amber</span> for what
            uses it. Select one to open it on GitHub.
          </p>
        )}
      </div>

      <ul data-module-list className="space-y-2 md:hidden">
        {map.modules.map((item) => (
          <li
            key={item.id}
            className="rounded-observatory border border-white/10 p-3 text-sm"
          >
            <button
              type="button"
              onClick={() => setAsking(item)}
              className={`${choice(false)} font-mono text-xs`}
            >
              {item.file}
            </button>
            {cited.has(item.id) && (
              <p className="mt-1 text-xs text-observatory-cyan">
                Cited by the open investigation step.
              </p>
            )}
            <p className="mt-1">{item.description}</p>
            <p className="text-xs text-observatory-muted">{summary(item.id)}</p>
          </li>
        ))}
      </ul>

      <p className="text-xs text-observatory-muted">
        {cited.size > 0 &&
          `Outlined: ${plural(cited.size, unit)} the open investigation step cites. `}
        {map.links.some((link) => link.via) &&
          "Dashed lines reach a file through a re-export. "}
        {mostUsed.length === 1 ? "Most used" : "Most used (tied)"}:{" "}
        {mostUsed.map((m) => m.label ?? m.file.split("/").pop()).join(", ")},
        used by {usedBy.get(mostUsed[0]!.id)?.length ?? 0}. Only references
        between these {unit}s are shown: not calls to other folders, other
        services, or the database.
      </p>

      {asking && (
        <ModalOverlay title="Open on GitHub?" onClose={() => setAsking(null)}>
          <p className="font-mono text-xs text-observatory-cyan">
            {[map.folder, asking.file].filter(Boolean).join("/")}
          </p>
          <p className="mt-2">{asking.description}</p>
          <p className="mt-2 text-xs text-observatory-muted">
            This opens github.com in a new tab, at {map.revision.slice(0, 7)}.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              data-autofocus
              onClick={() => setAsking(null)}
              className={choice(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                window.open(
                  moduleUrl(map, asking),
                  "_blank",
                  "noopener,noreferrer",
                );
                setAsking(null);
              }}
              className={choice(true)}
            >
              Open on GitHub
            </button>
          </div>
        </ModalOverlay>
      )}
    </section>
  );
}
