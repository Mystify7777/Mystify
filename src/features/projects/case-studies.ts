import type { RegistryId } from "@/data/registry/types";

/**
 * Authored Recruiter case-study content (#177), keyed by registry project ID.
 *
 * This is presentation content, not registry truth: the registry keeps facts
 * (status, stack, deployment, decision records) and this file adds only what it
 * has no field for: the problem/solution framing, the owner's own contribution
 * wording, and capabilities that each point at the source that backs them.
 *
 * Rules for editing it:
 * - `contribution` and `role` are owner-confirmed wording (see
 *   docs/audits/74-content-audit.md). `role` is its short form for cards. If no wording has been supplied, leave it
 *   out; the page then says so instead of guessing.
 * - A capability or decision is a statement about the project, and carries the
 *   source that supports it. No source, no entry.
 * - No metrics. Add one only with a link to where it was measured.
 */

export type EvidenceKind =
  "story" | "source" | "issue" | "pr" | "commit" | "ci";

export interface EvidenceLink {
  label: string;
  url: string;
  kind: EvidenceKind;
}

export interface CaseStudyPoint {
  title: string;
  detail: string;
  /** What kind of backing this has, when that is not "implemented". */
  qualifier?: string;
  evidence: EvidenceLink[];
}

export interface CaseStudy {
  /** What went wrong without it. One plain sentence. */
  problem?: string;
  /** What it does about that. One or two plain sentences. */
  solution?: string;
  /** The owner's own words about their contribution. Verbatim. */
  contribution?: string;
  /** What it is, in one plain sentence. Implemented behaviour only. */
  summary?: string;
  /** The contribution in a few words, team work kept distinct. */
  role?: string;
  /** The one piece of proof to show before any expanding. */
  proof?: EvidenceLink;
  /** How the product got here, where that is part of the story. */
  evolution?: string;
  capabilities?: CaseStudyPoint[];
  /**
   * Decisions, for projects whose decisions are not yet registry records. When
   * the registry has them, the registry wins and this is ignored.
   */
  decisions?: CaseStudyPoint[];
  /** Supporting links and notes for the whole project. */
  evidence?: EvidenceLink[];
  evidenceNotes?: string[];
}

const STORIES = "https://github.com/Mystify7777/stories/blob/master/stories";
const HALO = "https://github.com/Mystify7777/Halotask-Pro";
const AQUA = "https://github.com/Mystify7777/aquaveda-v2";
const SHIELD = "https://github.com/Mystify7777/CyberShield";
const STOCK =
  "https://github.com/Mystify7777/StockSphere/blob/12a9d850567648a65895bac250ed6d7bb96973c2/backend/src/main/java/com/stocksphere";
const STOCK_STORIES =
  "https://github.com/Mystify7777/stories/blob/29f4ac76a157bc233aeda3ffca60ddd285bca714/stories/stocksphere";

// Partial on purpose: a project with no entry has no
// authored case study yet, and the page says so instead of filling the gap.
export const CASE_STUDIES: Readonly<Partial<Record<RegistryId, CaseStudy>>> = {
  halotask: {
    summary:
      "A productivity app for planning tasks and following through, including while offline.",
    role: "Sole developer",
    contribution:
      "Sole developer: took it from a vanilla todo list to a MERN productivity app. I built HaloTask Pro with assistance from Claude and ChatGPT, which I used as development tools throughout the project.",
    proof: {
      label: "The Queue Is a Promise: how offline changes survive",
      url: `${STORIES}/halotask-pro/03-the-queue-is-a-promise.md`,
      kind: "story",
    },
    evolution:
      "It began as a vanilla JavaScript todo list, was rebuilt on the MERN stack, and grew reminders, a Growth Tree, offline support and installability. Shared projects are still being added.",
    problem:
      "A task manager that fails when the connection drops, the session expires or the account changes can lose work or report it as saved when it is not.",
    solution:
      "Changes are saved on the device first, queued, and replayed to the server when it is reachable. Pending and rejected changes are shown as such, never reported as synced.",
    capabilities: [
      {
        title: "Offline task queue",
        detail:
          "Edits fold into one pending intent per task and replay in order after reconnecting; the queue lives in IndexedDB and is written in the same transaction as the task list.",
        evidence: [
          {
            label: "The Queue Is a Promise",
            url: `${STORIES}/halotask-pro/03-the-queue-is-a-promise.md`,
            kind: "story",
          },
          { label: "#57", url: `${HALO}/issues/57`, kind: "issue" },
        ],
      },
      {
        title: "Changes stay with the account that made them",
        detail:
          "A queued change replays only under the session that created it, and a password reset revokes older sessions through JWT token versioning.",
        evidence: [
          {
            label: "1f9dbee",
            url: `${HALO}/commit/1f9dbeead169b7859317b70ce241e7de8f1cb855`,
            kind: "commit",
          },
        ],
      },
      {
        title: "Durable completion history",
        detail:
          "Completing or reopening a task writes an exact completion record, so history is a log of events rather than a replaceable daily snapshot.",
        evidence: [{ label: "#47", url: `${HALO}/issues/47`, kind: "issue" }],
      },
      {
        title: "Server-authoritative Growth Tree",
        detail:
          "Progress XP is awarded by the server through an atomic, ledgered attempt, not trusted from the client.",
        evidence: [
          {
            label: "e95ba08",
            url: `${HALO}/commit/e95ba08b107dcb0bd7e2941850bfb8246727b309`,
            kind: "commit",
          },
        ],
      },
      {
        title: "Personal tasks and shared projects",
        detail:
          "Projects have their own membership and assignment records, separate from personal tasks. Project changes are online-only in the current implementation.",
        qualifier: "Implemented; project edits do not work offline",
        evidence: [{ label: "#70", url: `${HALO}/issues/70`, kind: "issue" }],
      },
    ],
    decisions: [
      {
        title: "The offline queue became a durable transaction",
        detail:
          "Moved from a retry mechanism to local-first IndexedDB transactions with coalescing and acknowledgement reconciliation. Multi-device ordering is a documented limit.",
        evidence: [
          { label: "#61", url: `${HALO}/issues/61`, kind: "issue" },
          { label: "#62", url: `${HALO}/issues/62`, kind: "issue" },
        ],
      },
      {
        title: "Reminder emails are at-most-once",
        detail:
          "After an ambiguous provider outcome the server does not retry, rather than risk a duplicate email it cannot take back.",
        evidence: [{ label: "#68", url: `${HALO}/pull/68`, kind: "pr" }],
      },
    ],
    evidence: [
      {
        label: "Full story: HaloTask Pro",
        url: `${STORIES}/halotask-pro/README.md`,
        kind: "story",
      },
      {
        label: "Run for 0fc6b43",
        url: `${HALO}/actions/runs/48540462819`,
        kind: "ci",
      },
    ],
    evidenceNotes: [
      "The story reports the CI run above as successful; it was not re-run for this page.",
    ],
  },

  cybershield: {
    summary:
      "Check suspicious messages and links, report incidents and learn safer habits in a moderated community.",
    role: "Project lead and primary developer",
    proof: {
      label: "Incident reports, with sensitive details encrypted",
      url: `${SHIELD}/blob/a599a1a/server/src/controllers/reportController.js`,
      kind: "source",
    },
    problem:
      "Someone who gets a suspicious message or link needs a way to check it, report it and learn what to watch for.",
    solution:
      "A cybersecurity awareness platform where people report incidents, check a link with TrustScan, and learn through community content and games.",
    contribution:
      "Project lead and primary developer; built the application from scratch and led its implementation across the product. Used AI agents as development tools. Aditya contributed selected frontend work.",
    capabilities: [
      {
        title: "Incident reporting and follow-up",
        detail:
          "Reports can carry an evidence file and be filed anonymously. Sensitive descriptions are encrypted and hidden from the public list, and administrators move each report through its statuses.",
        evidence: [
          {
            label: "reportController.js",
            url: `${SHIELD}/blob/a599a1a/server/src/controllers/reportController.js`,
            kind: "source",
          },
        ],
      },
      {
        title: "Moderated knowledge articles",
        detail:
          "Members submit articles, and an administrator approves or rejects each one before it is public.",
        evidence: [
          {
            label: "articleController.js",
            url: `${SHIELD}/blob/a599a1a/server/src/controllers/articleController.js`,
            kind: "source",
          },
        ],
      },
      {
        title: "TrustScan: explainable link checks",
        detail:
          "Passive-only checks (certificate, security headers, DNS, public reputation) become a 0 to 100 score with a verdict, a confidence level and the factors behind it. Incomplete evidence caps the score instead of looking reassuring.",
        evidence: [
          {
            label: "TrustScan",
            url: `${STORIES}/cybershield/03-trustscan-useful-evidence-without-intrusive-scanning.md`,
            kind: "story",
          },
          {
            label: "A score is not a verdict",
            url: `${STORIES}/cybershield/04-a-score-is-not-a-verdict-from-the-universe.md`,
            kind: "story",
          },
        ],
      },
      {
        title: "Scans run in a background worker",
        detail:
          "Jobs are claimed atomically, retried a bounded number of times and recovered on startup, and checking status never starts work. The worker is process-local; a distributed queue is planned, not built.",
        qualifier: "Implemented; distributed queue is planned",
        evidence: [
          {
            label: "#58",
            url: `${SHIELD}/pull/58`,
            kind: "pr",
          },
          {
            label: "Jobs and reports",
            url: `${STORIES}/cybershield/05-jobs-reports-and-the-promise-of-a-finished-result.md`,
            kind: "story",
          },
        ],
      },
      {
        title: "Scam-message check as a separate service",
        detail:
          "A FastAPI service behind the API scores a message against a short keyword list. It is a rule-based check, not a trained model.",
        evidence: [
          {
            label: "predictor.py",
            url: `${SHIELD}/blob/a599a1a/ai-service/app/services/predictor.py`,
            kind: "source",
          },
        ],
      },
    ],
    evidence: [
      {
        label: "Full story: CyberShield",
        url: `${STORIES}/cybershield/README.md`,
        kind: "story",
      },
    ],
  },

  "aquaveda-v2": {
    summary:
      "A civic water platform being rebuilt to report local issues, share reviewed knowledge and coordinate projects.",
    role: "Product and technical lead, v2 rebuild",
    proof: {
      label: "Decision record: a crash-safe governance audit trail",
      url: `${AQUA}/blob/cb21070/docs/adr/ADR-0014-durable-governance-audit-consistency.md`,
      kind: "source",
    },
    problem:
      "AquaVeda began as a Smart India Hackathon 2024 project focused on helping people discover and share water-efficient techniques to address water scarcity.",
    solution:
      "v2 is a deliberate rebuild: the original stayed as a reference for product intent and proven logic, and was not ported file by file.",
    contribution:
      "Product and technical lead for the v2 rebuild, working with primary contributors Aditya, Shubham and Manshi.",
    capabilities: [
      {
        title: "Searchable knowledge library",
        detail:
          "Discovery uses MongoDB's built-in text index with deterministic pagination, and only the indexes the real queries needed. It was benchmarked before any search engine was considered.",
        evidence: [
          {
            label: "Measure the query",
            url: `${STORIES}/aquaveda-v2/03-knowledge-discovery-benchmark.md`,
            kind: "story",
          },
          { label: "#285", url: `${AQUA}/pull/285`, kind: "pr" },
        ],
      },
      {
        title: "Revision-safe Knowledge publishing",
        detail:
          "An approved article stays public while its author drafts the next version; a submitted snapshot is immutable.",
        qualifier: "Accepted design (ADR-0016); persistence merged in PR #307",
        evidence: [
          {
            label: "Immutable revisions",
            url: `${STORIES}/aquaveda-v2/05-immutable-knowledge-revisions-and-migration.md`,
            kind: "story",
          },
          { label: "#307", url: `${AQUA}/pull/307`, kind: "pr" },
        ],
      },
      {
        title: "Crash-safe governance audit trail",
        detail:
          "An account change and its audit event are written together, so a crash cannot leave a change with no record of it.",
        evidence: [
          {
            label: "Surviving crashes",
            url: `${STORIES}/aquaveda-v2/04-durable-governance-audit-outbox.md`,
            kind: "story",
          },
          { label: "#204", url: `${AQUA}/issues/204`, kind: "issue" },
        ],
      },
    ],
    evidence: [
      {
        label: "Full story: AquaVeda v2",
        url: `${STORIES}/aquaveda-v2/README.md`,
        kind: "story",
      },
    ],
  },

  stocksphere: {
    summary:
      "Inventory management for shop owners, with products and stock kept separately for each of their shops.",
    role: "Built the full-stack platform",
    contribution:
      "Built the full-stack inventory platform: Spring Boot, MySQL and React.",
    proof: {
      label: "Ownership Is a Query Shape",
      url: `${STOCK_STORIES}/02-ownership-is-a-query-shape.md`,
      kind: "story",
    },
    problem:
      "Stock tracked in notebooks and memory is hard to trust, more so across more than one shop.",
    solution:
      "Each owner manages their own shops, with stock changes recorded and low stock easy to spot.",
    capabilities: [
      {
        title: "Ownership boundaries",
        detail:
          "Shop and product operations check the signed-in owner's identity. Transfers check both shops before looking up the destination SKU.",
        evidence: [
          {
            label: "Ownership Is a Query Shape",
            url: `${STOCK_STORIES}/02-ownership-is-a-query-shape.md`,
            kind: "story",
          },
          {
            label: "ProductService.java",
            url: `${STOCK}/product/service/ProductService.java`,
            kind: "source",
          },
        ],
      },
      {
        title: "Stock movement history and transfers",
        detail:
          "Stock changes are recorded as movements. Transfers between two shops owned by the caller save both product quantities and both movement rows in one transaction.",
        evidence: [
          {
            label: "Every Stock Change Leaves a Row",
            url: `${STOCK_STORIES}/05-every-stock-change-leaves-a-row.md`,
            kind: "story",
          },
          {
            label: "A Transfer Is Two Rows and One Transaction",
            url: `${STOCK_STORIES}/06-a-transfer-is-two-rows-and-one-transaction.md`,
            kind: "story",
          },
          {
            label: "StockTransferService.java",
            url: `${STOCK}/stocktransfer/service/StockTransferService.java`,
            kind: "source",
          },
        ],
      },
    ],
    evidence: [
      {
        label: "StockSphere engineering book",
        url: `${STOCK_STORIES}/README.md`,
        kind: "story",
      },
      {
        label: "One Test Class and a Self-Assessment",
        url: `${STOCK_STORIES}/10-one-test-class-and-a-self-assessment.md`,
        kind: "story",
      },
    ],
  },

  "aquaveda-v0": {
    contribution: "SIH team project; I contributed as a team member.",
  },
};

const ADR =
  "https://github.com/Mystify7777/aquaveda-v2/blob/106ad4e452f028bc1e2f9d61f7a73210e57bec10/docs/adr";

/**
 * Sources for decisions that live in the registry, keyed by tradeoff record ID.
 * The registry keeps the decision's wording; this adds only where to check it,
 * so nothing here repeats what a record already says.
 */
export const DECISION_EVIDENCE: Readonly<
  Partial<Record<RegistryId, EvidenceLink[]>>
> = {
  "aquaveda-v2:tradeoff-new-repository": [
    {
      label: "From SIH to a deliberate rebuild",
      url: `${STORIES}/aquaveda-v2/01-from-sih-to-deliberate-rebuild.md`,
      kind: "story",
    },
  ],
  "aquaveda-v2:tradeoff-express-api-service": [
    {
      label: "ADR-0002: Express backend boundary",
      url: `${ADR}/ADR-0002-backend-architecture.md`,
      kind: "source",
    },
    {
      label: "From SIH to a deliberate rebuild",
      url: `${STORIES}/aquaveda-v2/01-from-sih-to-deliberate-rebuild.md`,
      kind: "story",
    },
  ],
  "aquaveda-v2:tradeoff-embedded-lifecycle-history": [
    {
      label: "Immutable revisions",
      url: `${STORIES}/aquaveda-v2/05-immutable-knowledge-revisions-and-migration.md`,
      kind: "story",
    },
    {
      label: "ADR-0016: Knowledge revision lifecycle",
      url: `${ADR}/ADR-0016-knowledge-revision-lifecycle.md`,
      kind: "source",
    },
  ],
  "aquaveda-v2:tradeoff-conditional-lifecycle-writes": [
    {
      label: "Surviving crashes",
      url: `${STORIES}/aquaveda-v2/04-durable-governance-audit-outbox.md`,
      kind: "story",
    },
  ],
  "aquaveda-v2:tradeoff-governance-audit-outbox": [
    {
      label: "ADR-0014: Durable governance audit",
      url: `${ADR}/ADR-0014-durable-governance-audit-consistency.md`,
      kind: "source",
    },
    {
      label: "Surviving crashes",
      url: `${STORIES}/aquaveda-v2/04-durable-governance-audit-outbox.md`,
      kind: "story",
    },
  ],
  "cybershield:tradeoff-ai-service": [
    {
      label: "The AI service and the deployment seam",
      url: `${STORIES}/cybershield/06-the-ai-service-and-the-deployment-seam.md`,
      kind: "story",
    },
  ],
  "cybershield:tradeoff-process-local-worker": [
    {
      label: "Jobs and reports",
      url: `${STORIES}/cybershield/05-jobs-reports-and-the-promise-of-a-finished-result.md`,
      kind: "story",
    },
    { label: "#58", url: `${SHIELD}/pull/58`, kind: "pr" },
  ],
  "cybershield:tradeoff-job-report-split": [
    {
      label: "Jobs and reports",
      url: `${STORIES}/cybershield/05-jobs-reports-and-the-promise-of-a-finished-result.md`,
      kind: "story",
    },
  ],
};

export const getDecisionEvidence = (recordId: string): EvidenceLink[] =>
  DECISION_EVIDENCE[recordId] ?? [];

export const getCaseStudy = (id: RegistryId): CaseStudy | undefined =>
  CASE_STUDIES[id];
