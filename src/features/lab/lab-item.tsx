import React from "react";
import { LAB_ACCENT } from "@/features/lab/accent";
import type { LabItem } from "@/features/lab/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * Content shared by a lane card and the focus panel. Built only from spans so
 * it is valid inside a button; every fact it shows was decided by the view
 * model, so this file never checks the mode.
 */
export function LabItemBody({
  item,
  mode,
  nameId,
}: {
  item: LabItem;
  mode: ObservatoryMode;
  nameId: string;
}) {
  const accent = LAB_ACCENT[mode];
  const { anatomy } = item;

  return (
    <>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-observatory-muted">
        <span id={nameId} className="text-observatory-ink">
          {item.label}
        </span>
        <span
          data-lab-state={item.state}
          className={`rounded border px-1.5 py-0.5 ${accent.border} ${accent.text}`}
        >
          {item.stateLabel}
        </span>
        {item.experimental ? (
          <span className="rounded border border-white/20 px-1.5 py-0.5 text-observatory-ink">
            Experimental
          </span>
        ) : null}
        <span>Registry status: {item.statusLabel}</span>
      </span>

      {item.entryQuestion ? (
        <span className="mt-2 block text-sm leading-6 text-observatory-ink">
          {item.entryQuestion}
        </span>
      ) : null}
      {item.engineeringIdentity ? (
        <span className={`mt-1 block font-mono text-xs ${accent.text}`}>
          {item.engineeringIdentity}
        </span>
      ) : null}

      {item.succeeds ? (
        <span
          data-lab-succeeds={item.succeeds.id}
          className="mt-2 block text-xs text-observatory-ink"
        >
          Successor to {item.succeeds.label}
          <span className="text-observatory-muted">
            {" "}
            · {item.succeeds.stateLabel}
          </span>
        </span>
      ) : null}
      {item.succeededBy ? (
        <span
          data-lab-succeeded-by={item.succeededBy.id}
          className="mt-1 block text-xs text-observatory-ink"
        >
          Succeeded by {item.succeededBy.label}
          <span className="text-observatory-muted">
            {" "}
            · {item.succeededBy.stateLabel}
          </span>
        </span>
      ) : null}

      {item.summary ? (
        <span className="mt-2 block text-xs leading-5 text-observatory-muted">
          {item.summary}
        </span>
      ) : null}
      {item.thesis ? (
        <span className="mt-1 block text-xs italic leading-5 text-observatory-muted">
          {item.thesis}
        </span>
      ) : null}

      {item.deferral ? (
        <span
          data-lab-deferral
          className="mt-2 block text-xs leading-5 text-observatory-ink"
        >
          {item.deferral.since ? (
            <>Dormant since {item.deferral.since}. </>
          ) : null}
          {item.deferral.revivalCondition ? (
            <>Revives when: {item.deferral.revivalCondition}</>
          ) : null}
        </span>
      ) : null}

      {item.deployment || item.lastActivity ? (
        <span className="mt-2 flex flex-wrap gap-x-3 font-mono text-[10px] text-observatory-muted">
          {item.deployment ? <span>{item.deployment}</span> : null}
          {item.lastActivity ? (
            <span>Last activity {item.lastActivity}</span>
          ) : null}
        </span>
      ) : null}

      {item.linked ? (
        <span
          data-lab-linked
          className="mt-2 block font-mono text-[10px] text-observatory-muted"
        >
          Linked records: {item.linked.constraints} constraints ·{" "}
          {item.linked.tradeoffs} tradeoffs · {item.linked.observations}{" "}
          observations
        </span>
      ) : null}

      {anatomy ? (
        <span
          data-lab-anatomy
          className="mt-2 block space-y-0.5 font-mono text-[10px] text-observatory-muted"
        >
          <span className="block">
            {anatomy.identifier} · {anatomy.statusCode} · {anatomy.typeCode}
          </span>
          <AnatomyList label="Constraints" values={anatomy.constraints} />
          <AnatomyList label="Tradeoffs" values={anatomy.tradeoffs} />
          <AnatomyList label="Observations" values={anatomy.observations} />
        </span>
      ) : null}
    </>
  );
}

function AnatomyList({ label, values }: { label: string; values: string[] }) {
  return (
    <span className="block">
      {label}: {values.length > 0 ? values.join("; ") : "none recorded"}
    </span>
  );
}
