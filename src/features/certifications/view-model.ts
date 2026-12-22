import {
  getCredentials,
  getVerificationReference,
} from "@/data/certifications/store";
import type {
  Credential,
  CredentialKind,
  VerificationReference,
} from "@/data/certifications/types";
import { getProject } from "@/data/registry/store";
import {
  certificationsDepthFor,
  type CertificationsDepth,
} from "@/features/certifications/depth";
import { effectiveMode } from "@/components/shell/apps/registry";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export const KIND_LABEL: Record<CredentialKind, string> = {
  certification: "Certifications",
  award: "Awards",
  competition: "Competitions",
  contributor: "Contributor achievements",
};

const KIND_ORDER: readonly CredentialKind[] = [
  "certification",
  "award",
  "competition",
  "contributor",
];

/** Shown when a credential has no verification reference. Not a judgement of the claim. */
export const UNVERIFIED_NOTE = "No verification reference on file yet.";

/**
 * What a visitor reads where the data keeps an authoring reference. The raw
 * reference (`credential.source`, e.g. a document name and section) stays in
 * the data and in `Provenance.ref`; it is an authoring note, not visitor copy.
 */
export const ORIGIN_LABEL = "Source: stated by the portfolio owner";
export const PROVENANCE_LABEL: Record<Provenance["kind"], string> = {
  AUTHORED: "Written by the portfolio owner",
  REGISTRY: "Taken from the project registry",
};

export interface Provenance {
  kind: "AUTHORED" | "REGISTRY";
  ref: string;
}

export interface VerificationView {
  state: "verified" | "unverified";
  /** The state in words, always shown. */
  text: string;
  link?: { label: string; href: string };
  credentialId?: string;
  /** Engineer only: the central reference id, when there is one. */
  referenceId?: string;
}

export interface CredentialItem {
  id: string;
  name: string;
  issuer: string;
  outcome?: string;
  kindLabel: string;
  verification: VerificationView;
  standing?: string;
  /** Explorer and Engineer. */
  when?: string;
  origin?: string;
  projects?: { id: string; name: string }[];
  /** Engineer only. */
  kind?: CredentialKind;
  provenance?: Provenance;
}

export interface CredentialGroup {
  kind: CredentialKind | "all";
  label: string;
  items: CredentialItem[];
}

export interface CertificationsView {
  mode: ObservatoryMode;
  label: string;
  anatomy: boolean;
  total: number;
  verifiedCount: number;
  groups: CredentialGroup[];
}

export interface CertificationsViewInput {
  mode: ObservatoryMode | null;
  /** For tests: replace the stored data. */
  data?: {
    credentials: readonly Credential[];
    reference: (id: string) => VerificationReference | undefined;
  };
}

function whenOf(c: Credential): string | undefined {
  if (c.year !== undefined) return String(c.year);
  if (c.since !== undefined) return `since ${c.since}`;
  return undefined;
}

function projectName(id: string): string {
  const project = getProject(id);
  if (!project) return id;
  return project.version === undefined
    ? project.name
    : `${project.name} v${project.version}`;
}

function verificationOf(
  credential: Credential,
  reference: (id: string) => VerificationReference | undefined,
  depth: CertificationsDepth,
): VerificationView {
  const v = credential.verification;
  const ref = v.state === "verified" ? reference(v.referenceId) : undefined;
  // A verified credential whose reference is missing is shown as unverified,
  // never as verified without a link to check.
  if (!ref) return { state: "unverified", text: UNVERIFIED_NOTE };
  return {
    state: "verified",
    text: "Verified",
    link: { label: ref.label, href: ref.url },
    credentialId: ref.credentialId,
    referenceId: depth.anatomy ? ref.id : undefined,
  };
}

/**
 * Build everything the Certifications App renders, for one mode. Pure. Mode
 * gating happens here, so a view never contains data its mode should not show.
 */
export function buildCertificationsView({
  mode: requestedMode,
  data,
}: CertificationsViewInput): CertificationsView {
  const mode = effectiveMode(requestedMode);
  const depth = certificationsDepthFor(mode);
  const credentials = data?.credentials ?? getCredentials();
  const reference = data?.reference ?? getVerificationReference;

  const toItem = (c: Credential): CredentialItem => ({
    id: c.id,
    name: c.name,
    issuer: c.issuer.name,
    outcome: c.outcome,
    kindLabel: KIND_LABEL[c.kind],
    verification: verificationOf(c, reference, depth),
    standing: c.standing?.toLowerCase(),
    when: depth.history ? whenOf(c) : undefined,
    origin: depth.history ? ORIGIN_LABEL : undefined,
    projects: depth.history
      ? c.projectIds.map((id) => ({ id, name: projectName(id) }))
      : undefined,
    kind: depth.anatomy ? c.kind : undefined,
    provenance: depth.anatomy ? { kind: "AUTHORED", ref: c.source } : undefined,
  });

  const items = credentials.map(toItem);
  const verifiedFirst = [...items].sort(
    (a, b) =>
      Number(b.verification.state === "verified") -
      Number(a.verification.state === "verified"),
  );

  const groups: CredentialGroup[] = depth.grouped
    ? KIND_ORDER.flatMap((kind) => {
        const inKind = credentials
          .map((c, i) => ({ c, item: items[i] }))
          .filter(({ c }) => c.kind === kind)
          .map(({ item }) => item);
        return inKind.length > 0
          ? [{ kind, label: KIND_LABEL[kind], items: inKind }]
          : [];
      })
    : [{ kind: "all", label: "All credentials", items: verifiedFirst }];

  return {
    mode,
    label: depth.label,
    anatomy: depth.anatomy,
    total: items.length,
    verifiedCount: items.filter((i) => i.verification.state === "verified")
      .length,
    groups,
  };
}
