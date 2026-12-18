import React from "react";
import type { EvidenceLink } from "@/features/projects/case-studies";

const KIND_LABEL: Record<EvidenceLink["kind"], string> = {
  story: "Story",
  source: "Source",
  issue: "Issue",
  pr: "PR",
  commit: "Commit",
  ci: "CI",
};

/** Outbound links to where a claim can be checked, each tagged by kind. */
export function EvidenceLinks({ links }: { links: EvidenceLink[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {links.map((link) => (
        <li key={link.url}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-observatory-muted underline-offset-2 hover:text-observatory-ink hover:underline"
          >
            <span className="font-mono text-[10px] uppercase tracking-wider">
              {KIND_LABEL[link.kind]}
            </span>{" "}
            {link.label} <span aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
