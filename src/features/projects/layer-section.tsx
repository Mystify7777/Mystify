"use client";

import React, { useId, useState, type ReactNode } from "react";
import { Collapse } from "@/components/motion/collapse";
import type { ProjectLayer } from "@/features/projects/view-model";

interface LayerSectionProps {
  layer: ProjectLayer;
  defaultOpen?: boolean;
  children: ReactNode;
}

/**
 * One layer of progressive depth. A layer with content is a disclosure; a
 * layer with nothing recorded states that plainly and has nothing to open.
 */
export function LayerSection({
  layer,
  defaultOpen = false,
  children,
}: LayerSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const headingId = `${bodyId}-heading`;

  const label = (
    <>
      <span className="font-mono text-[11px] text-observatory-muted">
        Layer {layer.number}
      </span>
      <span className="ml-3 text-sm text-observatory-ink">{layer.title}</span>
      <span className="ml-3 font-mono text-[11px] text-observatory-muted">
        {layer.summary}
      </span>
    </>
  );

  return (
    <section
      aria-labelledby={headingId}
      data-layer={layer.id}
      className="rounded-xl border border-white/10"
    >
      <h3 id={headingId} className="m-0">
        {layer.emptyMessage ? (
          <div className="px-4 py-3">{label}</div>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((current) => !current)}
            className="flex w-full items-center px-4 py-3 text-left transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
          >
            {label}
          </button>
        )}
      </h3>

      {layer.emptyMessage ? (
        <p className="px-4 pb-4 text-xs leading-5 text-observatory-muted">
          {layer.emptyMessage}
        </p>
      ) : (
        <Collapse id={bodyId} open={open} className="px-4 pb-4">
          {children}
        </Collapse>
      )}
    </section>
  );
}
