"use client";

import { useMemo } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { CERTIFICATIONS_ACCENT } from "@/features/certifications/accent";
import {
  buildCertificationsView,
  type CredentialItem,
  type Provenance,
} from "@/features/certifications/view-model";

const EYEBROW =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted";

function ProvenanceTag({ provenance }: { provenance?: Provenance }) {
  if (!provenance) return null;
  return (
    <span
      data-provenance={provenance.kind}
      className="mt-1 block font-mono text-[10px] text-observatory-muted"
    >
      {provenance.kind} · {provenance.ref}
    </span>
  );
}

function CredentialRow({ item }: { item: CredentialItem }) {
  const v = item.verification;
  const meta = [item.issuer, item.outcome, item.when].filter(Boolean);
  return (
    <li
      data-credential={item.id}
      data-verification={v.state}
      className="rounded-xl border border-white/10 p-3"
    >
      <p className="text-sm font-medium text-observatory-ink">{item.name}</p>
      <p className="mt-1 text-xs leading-5 text-observatory-muted">
        {meta.join(" · ")}
      </p>
      <p className="mt-2 text-xs leading-5 text-observatory-muted">
        <span
          className={
            v.state === "verified"
              ? "font-mono text-observatory-ink"
              : "font-mono"
          }
        >
          {v.state === "verified" ? "Verified" : "Not verified"}
        </span>
        {" · "}
        {v.link ? (
          <a
            href={v.link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-observatory-ink"
          >
            {v.link.label}
          </a>
        ) : (
          v.text
        )}
        {v.credentialId ? ` · ID ${v.credentialId}` : ""}
        {item.standing ? ` · issuer reports ${item.standing}` : ""}
      </p>
      {item.projects && item.projects.length > 0 ? (
        <p className="mt-1 text-xs leading-5 text-observatory-muted">
          Related work: {item.projects.map((p) => p.name).join(", ")}
        </p>
      ) : null}
      {item.origin ? (
        <p className="mt-1 text-xs leading-5 text-observatory-muted">
          {item.origin === "Master Context v2 · Appendix"
            ? "Source · Personal credential records"
            : `Recorded in ${item.origin}`}
        </p>
      ) : null}
      {item.kind ? (
        <p className="mt-1 font-mono text-[10px] text-observatory-muted">
          id {item.id} · kind {item.kind}
          {v.referenceId
            ? ` · reference ${v.referenceId}`
            : " · reference none"}
        </p>
      ) : null}
      <ProvenanceTag provenance={item.provenance} />
    </li>
  );
}

/**
 * The Credentials App. One implementation for every mode: the mode arrives
 * as a prop and only chooses the lens (see CERTIFICATIONS_DEPTH). All content
 * is built by buildCertificationsView; this component only renders it.
 */
export function CertificationsApp({ mode }: AppProps) {
  const view = useMemo(() => buildCertificationsView({ mode }), [mode]);
  const accent = CERTIFICATIONS_ACCENT[view.mode];

  return (
    <article
      data-app="certifications"
      data-mode={view.mode}
      aria-label="Credentials"
      className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1"
    >
      <header>
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.2em] ${accent.text}`}
        >
          {view.label}
        </p>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-observatory-ink">
          Competitions and awards
        </h2>
        <p className="mt-1 text-sm leading-6 text-observatory-muted">
          {view.total === 0
            ? "No credentials recorded."
            : `${view.verifiedCount} of ${view.total} with a verification reference.`}
        </p>
      </header>

      {view.groups.map((group) => (
        <section
          key={group.kind}
          data-group={group.kind}
          aria-labelledby={`certifications-${group.kind}`}
          className="rounded-2xl border border-white/10 p-4"
        >
          <h3 id={`certifications-${group.kind}`} className={EYEBROW}>
            {group.label}
          </h3>
          <ul className="mt-4 space-y-3">
            {group.items.map((item) => (
              <CredentialRow key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
