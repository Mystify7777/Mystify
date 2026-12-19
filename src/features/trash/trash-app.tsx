"use client";

import React, { useMemo } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { pluralize } from "@/features/projects/format";
import {
  openProjectInShell,
  openProjectsIndexInShell,
} from "@/features/projects/open-in-shell";
import { TRASH_ACCENT } from "@/features/trash/accent";
import { buildVaultView, type VaultSources } from "@/features/trash/model";

// Large enough to press with a thumb, and a visible focus ring for keyboards.
const ACTION =
  "min-h-10 rounded-lg border px-4 py-2 font-mono text-xs text-observatory-ink transition duration-observatory ease-observatory motion-reduce:transition-none hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * The dock's Trash: retired work, kept on record. It lists the registry's
 * Archived projects with the reason each was retired, and says plainly when
 * there is no reason or nothing at all. It collects nothing from the visitor,
 * so there is nothing here to store or deliver.
 */
export function TrashApp({
  mode,
  sources,
}: AppProps & {
  /** Defaults to the registry; injectable so tests can supply fixtures. */
  sources?: VaultSources;
}) {
  const view = useMemo(() => buildVaultView(mode, sources), [mode, sources]);
  const accent = TRASH_ACCENT[view.mode];

  return (
    <article
      data-app="trash"
      data-mode={view.mode}
      aria-labelledby="trash-title"
      className="space-y-5"
    >
      <header>
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
        >
          Retired work
        </p>
        <h2
          id="trash-title"
          className="mt-2 text-2xl font-medium tracking-tight text-observatory-ink"
        >
          {view.name}
        </h2>
        <p className="mt-1 text-sm leading-6 text-observatory-muted">
          Nothing here is deleted. Work that has been retired stays on record,
          with the reason when one is recorded.
        </p>
      </header>

      {view.entries.length === 0 ? (
        <section
          data-vault-empty
          aria-label="Nothing retired"
          className={`rounded-2xl border border-dashed p-5 ${accent.border}`}
        >
          <p className="text-sm text-observatory-ink">
            Nothing has been retired.
          </p>
          <p className="mt-1 text-xs leading-5 text-observatory-muted">
            Projects whose status is Archived appear here, with the reason they
            were retired.
          </p>
          <button
            type="button"
            onClick={() => openProjectsIndexInShell("trash")}
            className={`${ACTION} ${accent.border} ${accent.outline} mt-4`}
          >
            Browse all projects
          </button>
        </section>
      ) : (
        <>
          <p
            role="status"
            className="font-mono text-[11px] text-observatory-muted"
          >
            {pluralize(view.entries.length, "retired project")}
          </p>
          <ul className="space-y-3">
            {view.entries.map((entry) => (
              <li
                key={entry.id}
                data-vault-entry={entry.id}
                className="rounded-2xl border border-white/10 p-4"
              >
                <h3 className="text-sm font-medium text-observatory-ink">
                  {entry.label}
                </h3>
                <p className="mt-1 text-sm leading-6 text-observatory-muted">
                  {entry.summary}
                </p>

                <p
                  data-vault-reason
                  className="mt-3 text-xs leading-5 text-observatory-ink"
                >
                  {entry.reason ? (
                    <>
                      <span className="text-observatory-muted">Why: </span>
                      {entry.reason}
                    </>
                  ) : (
                    <span className="text-observatory-muted">
                      No reason is recorded for this project.
                    </span>
                  )}
                </p>
                {entry.retiredOn ? (
                  <p className="mt-1 text-xs text-observatory-muted">
                    Retired {entry.retiredOn}
                  </p>
                ) : null}
                {entry.succeededBy ? (
                  <p
                    data-vault-successor
                    className="mt-1 text-xs text-observatory-muted"
                  >
                    Succeeded by {entry.succeededBy.label}
                  </p>
                ) : null}
                {entry.anatomy ? (
                  <p
                    data-vault-anatomy
                    className="mt-2 font-mono text-[10px] text-observatory-muted"
                  >
                    {entry.anatomy.identifier} · {entry.anatomy.status} ·{" "}
                    {entry.anatomy.type}
                  </p>
                ) : null}

                <button
                  type="button"
                  aria-label={`Open ${entry.label}`}
                  onClick={() => openProjectInShell(entry.id, "trash")}
                  className={`${ACTION} ${accent.border} ${accent.outline} mt-4`}
                >
                  Open project
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
