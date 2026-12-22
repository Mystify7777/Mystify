import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import type { Provenance } from "@/features/profile/view-model";
import type { ProjectStatus } from "@/data/registry/types";

/**
 * How a provenance reads to a visitor. The data keeps the exact internal
 * reference (a document section, a registry field) so every statement can be
 * traced and tested; none of that wording is meant to be shown. This is the one
 * place that turns it into plain words, used by the Profile and the Journey.
 */

// The owner's source document, by name and section. Visitors see "owner's
// words"; the section stays in the data.
const OWNER_DOCUMENT =
  /Master Context v\d+(?:\s*(?:§\s*[\d.]+|·\s*Appendix))?/g;
const CONFIRMED = /;?\s*owner-confirmed\s+\d{4}-\d{2}-\d{2}/i;

function registryDetail(ref: string): string {
  if (/^project\.version\s*·\s*project\.status$/.test(ref)) {
    return "versions and status";
  }
  const status = ref.match(/^project\.status\s*=\s*([A-Z_]+)$/);
  if (status) {
    const label = PROJECT_STATUS_LABELS[status[1] as ProjectStatus];
    return `status: ${label ?? status[1].toLowerCase().replace(/_/g, " ")}`;
  }
  // Any other field path reads as the field's own name.
  return ref.replace(/\bproject\./g, "").replace(/\s*=\s*/g, ": ");
}

function authoredDetail(ref: string): string {
  if (/^Owner confirmation\b/i.test(ref)) return "owner's words";
  return ref
    .replace(CONFIRMED, "")
    .replace(/^Owner-confirmed\s+/i, "")
    .replace(OWNER_DOCUMENT, "owner's words")
    .trim();
}

export function provenanceLabel(provenance: Provenance): string {
  return provenance.kind === "REGISTRY"
    ? `Registry · ${registryDetail(provenance.ref)}`
    : `Authored · ${authoredDetail(provenance.ref)}`;
}
