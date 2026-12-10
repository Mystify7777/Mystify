"use client";

import { useMemo } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import {
  FocusPanel,
  ProvenanceTag,
  SectionBody,
} from "@/features/profile/sections";
import { buildProfileView } from "@/features/profile/view-model";

/**
 * The Profile App. One implementation for every mode: the mode arrives as a
 * prop and only chooses the lens (see PROFILE_DEPTH). All content is built by
 * buildProfileView; this component only renders it.
 */
export function ProfileApp({ intent, mode }: AppProps) {
  const view = useMemo(
    () => buildProfileView({ mode, intent }),
    [mode, intent],
  );
  const accent = PROFILE_ACCENT[view.mode];

  return (
    <article
      data-app="profile"
      data-mode={view.mode}
      data-lens={view.lens}
      aria-label="Profile"
      className="max-h-[min(70vh,640px)] space-y-4 overflow-y-auto pr-1"
    >
      <header>
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
        >
          {view.label}
        </p>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-observatory-ink">
          {view.identity.name}
        </h2>
        <p className="mt-1 text-sm leading-6 text-observatory-muted">
          {view.identity.degree} · {view.identity.institution} · graduating{" "}
          {view.identity.graduating}
        </p>
        <ProvenanceTag provenance={view.identity.provenance} />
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

      {view.focus ? <FocusPanel focus={view.focus} mode={view.mode} /> : null}

      {view.sections.map((section) => (
        <SectionBody key={section.id} section={section} mode={view.mode} />
      ))}
    </article>
  );
}
