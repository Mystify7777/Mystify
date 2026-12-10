"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type {
  AppProps,
  TraversalTarget,
} from "@/components/shell/apps/contract";
import { LAB_ACCENT } from "@/features/lab/accent";
import { LabItemBody } from "@/features/lab/lab-item";
import { buildLabView, type LabLane } from "@/features/lab/view-model";

export interface LabAppProps extends AppProps {
  /**
   * Navigation only. When omitted the Lab offers no "open project" action, so
   * it works on its own until the shell decides what opening a project means.
   */
  onOpenProject?: (target: TraversalTarget) => void;
}

const BUTTON =
  "rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[11px] text-observatory-ink transition duration-observatory ease-observatory motion-reduce:transition-none hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * The Lab App. One implementation for every mode: the mode arrives as a prop
 * and only chooses depth (see LAB_DEPTH). Everything shown is built by
 * buildLabView from the registry; this component only renders it and reports
 * which project the visitor chose, so the shell-owned intent stays the single
 * source of what is in focus.
 */
export function LabApp({ intent, mode, navigate, onOpenProject }: LabAppProps) {
  const view = useMemo(() => buildLabView({ mode, intent }), [mode, intent]);
  const accent = LAB_ACCENT[view.mode];
  const focusedId = view.focus?.item.id ?? null;

  // Moving focus follows the visitor's choice: into the panel when a project
  // is chosen, back to the card they chose it from when the panel is cleared.
  // Skipped on first render so opening the window does not steal focus.
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelTitleRef = useRef<HTMLHeadingElement>(null);
  const originRef = useRef<string | null>(null);
  const previousFocusRef = useRef<string | null>(focusedId);
  const firstRender = useRef(true);

  useEffect(() => {
    const previous = previousFocusRef.current;
    previousFocusRef.current = focusedId;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (focusedId) {
      panelTitleRef.current?.focus();
      return;
    }
    if (!previous) return;

    const cards =
      rootRef.current?.querySelectorAll<HTMLElement>("[data-lab-card]");
    const origin = [...(cards ?? [])].find(
      (node) =>
        node.getAttribute("data-lab-card") === (originRef.current ?? previous),
    );
    // If the card is no longer listed, land on the app heading, never on <body>.
    (origin ?? headingRef.current)?.focus();
  }, [focusedId]);

  const choose = (id: string) => {
    originRef.current = id;
    navigate({ target: { kind: "project", id } });
  };

  return (
    <article
      ref={rootRef}
      data-app="lab"
      data-mode={view.mode}
      data-lens={view.lens}
      aria-label="Lab"
      className="max-h-[min(70vh,640px)] space-y-5 overflow-y-auto pr-1"
    >
      <header>
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
        >
          {view.label}
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 text-2xl font-medium tracking-tight text-observatory-ink focus:outline-none"
        >
          Work in progress, kept honest
        </h2>
        <p className="mt-1 text-sm leading-6 text-observatory-muted">
          Each entry&rsquo;s state comes from its registry status. Unfinished
          work is shown as unfinished.
        </p>
      </header>

      {view.notice ? (
        <p
          role="status"
          data-notice={view.notice.kind}
          className="rounded-2xl border border-observatory-amber/30 bg-observatory-amber/5 p-4 text-xs leading-5 text-observatory-amber"
        >
          {view.notice.message}
        </p>
      ) : null}

      {view.focus ? (
        <section
          aria-labelledby="lab-focus-title"
          data-lab-focus={view.focus.item.id}
          className={`space-y-3 rounded-2xl border p-4 ${accent.border}`}
        >
          <h3
            id="lab-focus-title"
            ref={panelTitleRef}
            tabIndex={-1}
            className="text-sm font-medium text-observatory-ink focus:outline-none"
          >
            {view.focus.item.label}
          </h3>
          <div>
            <LabItemBody
              item={view.focus.item}
              mode={view.mode}
              nameId="lab-focus-name"
            />
          </div>

          {view.focus.outsideLabNote ? (
            <p
              data-lab-outside
              className="text-xs leading-5 text-observatory-muted"
            >
              {view.focus.outsideLabNote}
            </p>
          ) : null}

          {view.focus.item.lineage ? (
            <div>
              <h4
                className={`font-mono text-[11px] uppercase tracking-wider ${accent.text}`}
              >
                Lineage
              </h4>
              <ol className="mt-2 space-y-2">
                {view.focus.item.lineage.map((node) => (
                  <li key={node.id}>
                    {node.isCurrent ? (
                      <span
                        aria-current="step"
                        className={`block rounded-lg border p-2 text-xs text-observatory-ink ${accent.border}`}
                      >
                        {node.label} · {node.stateLabel}
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-lab-lineage={node.id}
                        onClick={() =>
                          navigate({ target: { kind: "project", id: node.id } })
                        }
                        className={`${BUTTON} ${accent.outline} block w-full text-left`}
                      >
                        {node.label} · {node.stateLabel}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {onOpenProject ? (
              <button
                type="button"
                onClick={() => onOpenProject(view.focus!.item.target)}
                className={`${BUTTON} ${accent.outline}`}
              >
                Open project
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => navigate({})}
              className={`${BUTTON} ${accent.outline}`}
            >
              Clear focus
            </button>
          </div>
        </section>
      ) : null}

      {view.total === 0 && view.lanes.length === 0 ? (
        <p
          role="status"
          data-lab-empty
          className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-observatory-muted"
        >
          Nothing is in progress, deferred, planned or experimental in the
          registry right now.
        </p>
      ) : null}

      {view.lanes.map((lane) => (
        <Lane
          key={lane.id}
          lane={lane}
          selectedId={focusedId}
          onChoose={choose}
          mode={view.mode}
        />
      ))}

      {view.elsewhere ? (
        <p className="text-xs leading-5 text-observatory-muted">
          {view.elsewhere.implemented} implemented project
          {view.elsewhere.implemented === 1 ? " is" : "s are"} not listed here.
          Finished work lives in Projects.
        </p>
      ) : null}
    </article>
  );
}

function Lane({
  lane,
  selectedId,
  onChoose,
  mode,
}: {
  lane: LabLane;
  selectedId: string | null;
  onChoose: (id: string) => void;
  mode: AppProps["mode"];
}) {
  const accent = LAB_ACCENT[mode];
  const titleId = `lab-lane-${lane.id}`;

  return (
    <section aria-labelledby={titleId} data-lab-lane={lane.id}>
      <h3
        id={titleId}
        className={`font-mono text-[11px] uppercase tracking-wider ${accent.text}`}
      >
        {lane.title}
        <span className="ml-2 text-observatory-muted">{lane.items.length}</span>
      </h3>
      <p className="mt-1 text-xs leading-5 text-observatory-muted">
        {lane.description}
      </p>
      {lane.rule ? (
        <p
          data-lab-rule
          className="mt-1 font-mono text-[10px] text-observatory-muted"
        >
          Rule: {lane.rule}
        </p>
      ) : null}

      {lane.items.length === 0 ? (
        <p
          data-lab-lane-empty={lane.id}
          className="mt-2 rounded-xl border border-dashed border-white/15 p-3 text-xs text-observatory-muted"
        >
          {lane.emptyMessage}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {lane.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                data-lab-card={item.id}
                aria-pressed={item.id === selectedId}
                aria-labelledby={`lab-card-${item.id}-name`}
                onClick={() => onChoose(item.id)}
                className={`block w-full rounded-xl border p-3 text-left transition duration-observatory ease-observatory motion-reduce:transition-none hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${accent.outline} ${
                  item.id === selectedId ? accent.selected : "border-white/10"
                }`}
              >
                <LabItemBody
                  item={item}
                  mode={mode}
                  nameId={`lab-card-${item.id}-name`}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
