import React from "react";
import { EvidenceLinks } from "@/features/projects/evidence-links";
import type {
  ArchitectureLayer,
  ConstraintsLayer,
  DecisionsLayer,
  EvidenceLayer,
  Fact,
} from "@/features/projects/view-model";

const DETAIL_TEXT = "text-xs leading-5 text-observatory-muted";

function FactList({ facts }: { facts: Fact[] }) {
  if (facts.length === 0) return null;

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
      {facts.map((item) => (
        <React.Fragment key={item.label}>
          <dt className="font-mono text-observatory-muted">{item.label}</dt>
          <dd className="text-observatory-ink">{item.value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function MoreRecorded({ count }: { count: number }) {
  return count > 0 ? (
    <p className={`mt-3 ${DETAIL_TEXT}`}>{count} more recorded.</p>
  ) : null;
}

export function ArchitectureBody({ layer }: { layer: ArchitectureLayer }) {
  return <FactList facts={layer.facts} />;
}

export function DecisionsBody({ layer }: { layer: DecisionsLayer }) {
  return (
    <>
      <ul className="space-y-4">
        {layer.items.map((item) => (
          <li key={item.identifier ?? item.name} data-decision>
            <p className="text-sm text-observatory-ink">
              {item.name}
              {item.statusLabel ? (
                <span className="ml-2 font-mono text-[11px] text-observatory-muted">
                  {item.statusLabel}
                </span>
              ) : null}
            </p>
            <p className={`mt-1 ${DETAIL_TEXT}`}>{item.summary}</p>
            <p className="mt-1 font-mono text-[11px] text-observatory-muted">
              Gained {item.gained} · Gave up {item.sacrificed}
            </p>
            {item.rationale ? (
              <p className={`mt-2 ${DETAIL_TEXT}`}>
                <span className="font-mono">Why: </span>
                {item.rationale}
              </p>
            ) : null}
            {item.sources.length > 0 ? (
              <div className="mt-2">
                <EvidenceLinks links={item.sources} />
              </div>
            ) : null}
            {item.identifier ? (
              <p className="mt-1 font-mono text-[10px] text-observatory-muted">
                {item.identifier}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <MoreRecorded count={layer.hiddenCount} />
    </>
  );
}

export function ConstraintsBody({ layer }: { layer: ConstraintsLayer }) {
  return (
    <>
      <ul className="space-y-4">
        {layer.items.map((item) => (
          <li key={item.identifier ?? item.name} data-constraint>
            <p className="text-sm text-observatory-ink">
              {item.name}
              <span className="ml-2 font-mono text-[11px] text-observatory-muted">
                {item.typeLabel}
              </span>
            </p>
            <p className={`mt-1 ${DETAIL_TEXT}`}>{item.summary}</p>
            {item.fields.length > 0 ? (
              <div className="mt-2">
                <FactList facts={item.fields} />
              </div>
            ) : null}
            {item.identifier ? (
              <p className="mt-1 font-mono text-[10px] text-observatory-muted">
                {item.identifier}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <MoreRecorded count={layer.hiddenCount} />
    </>
  );
}

const LINK_CLASS =
  "text-observatory-ink underline underline-offset-4 hover:text-observatory-amber focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={LINK_CLASS}
    >
      {children}
    </a>
  );
}

export function EvidenceBody({ layer }: { layer: EvidenceLayer }) {
  const { deployment, repository, links, technologies, observations } = layer;

  return (
    <div className="space-y-5">
      <section aria-label="Deployment">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
          Deployment
        </h4>
        {deployment ? (
          <div className="mt-2 space-y-2">
            <p className="text-sm text-observatory-ink">{deployment.summary}</p>
            {deployment.url ? (
              <p className="text-xs">
                <ExternalLink href={deployment.url}>
                  {deployment.url}
                </ExternalLink>
              </p>
            ) : null}
            <FactList facts={deployment.facts} />
          </div>
        ) : (
          <p className={`mt-2 ${DETAIL_TEXT}`}>No deployment recorded.</p>
        )}
      </section>

      {repository ? (
        <section aria-label="Source">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
            Source
          </h4>
          <div className="mt-2 space-y-2">
            <p className="text-sm text-observatory-ink">
              {repository.url ? (
                <ExternalLink href={repository.url}>
                  {repository.label}
                </ExternalLink>
              ) : (
                repository.label
              )}
            </p>
            <FactList facts={repository.facts} />
          </div>
        </section>
      ) : null}

      {links.length > 0 ? (
        <section aria-label="Links">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
            Links
          </h4>
          <ul className="mt-2 space-y-1 text-xs">
            {links.map((link) => (
              <li key={link.url}>
                <ExternalLink href={link.url}>{link.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {technologies.length > 0 ? (
        <section aria-label="Technologies">
          <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
            Technologies
          </h4>
          <ul className="mt-2 flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <li
                key={technology}
                className="rounded-lg border border-white/10 px-2 py-1 font-mono text-[11px] text-observatory-ink"
              >
                {technology}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Observations">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
          Observations
        </h4>
        {observations.count === 0 ? (
          <p className={`mt-2 ${DETAIL_TEXT}`}>No observations recorded.</p>
        ) : observations.depth === "count" ? (
          <p className={`mt-2 ${DETAIL_TEXT}`}>
            {observations.count}{" "}
            {observations.count === 1 ? "observation" : "observations"}{" "}
            recorded.
          </p>
        ) : (
          <ul className="mt-2 space-y-3">
            {observations.items.map((item, index) => (
              <li key={item.identifier ?? index} data-observation>
                <p className="text-sm text-observatory-ink">
                  {item.typeLabel}
                  <span className="ml-2 font-mono text-[11px] text-observatory-muted">
                    {item.date}
                  </span>
                </p>
                {item.scope || item.observer || item.provenance ? (
                  <FactList
                    facts={[
                      ...(item.scope
                        ? [{ label: "Scope", value: item.scope }]
                        : []),
                      ...(item.observer
                        ? [{ label: "Observer", value: item.observer }]
                        : []),
                      ...(item.provenance
                        ? [{ label: "Provenance", value: item.provenance }]
                        : []),
                      ...(item.metadataKeys.length > 0
                        ? [
                            {
                              label: "Metadata",
                              value: item.metadataKeys.join(", "),
                            },
                          ]
                        : []),
                    ]}
                  />
                ) : null}
                {item.identifier ? (
                  <p className="mt-1 font-mono text-[10px] text-observatory-muted">
                    {item.identifier}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
