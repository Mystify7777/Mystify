import type { RegistryData } from "@/data/registry/types";

const projects: RegistryData["projects"] = [
  {
    id: "cybershield",
    name: "CyberShield",
    summary:
      "A security analysis platform focused on explainable trust decisions.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "COMPLETED",
    deploymentStatus: "VERIFIED_LIVE",
    completedAt: "2026-08-01T00:00:00Z",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://cyber-shield-eight.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "CyberShield" },
    entryQuestion: "Why should I trust this conclusion?",
    thesis: "Trust decisions should be explainable.",
    engineeringIdentity: "Evidence Aggregation",
    maturity: { flagship: true, recruiter: true },
    technologies: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "Python",
      "FastAPI",
    ],
  },
  {
    id: "halotask",
    name: "HaloTask Pro",
    summary:
      "A productivity application designed to remain useful through interruption and network failure.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "ACTIVE",
    deploymentStatus: "VERIFIED_LIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://halotask-pro.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "Halotask-Pro" },
    entryQuestion: "What happens when the network disappears?",
    thesis: "Productivity software should survive interruption.",
    engineeringIdentity: "Resilient Execution",
    maturity: { flagship: true, recruiter: true },
    technologies: [
      "React",
      "TypeScript",
      "Node.js",
      "Express",
      "MongoDB",
      "IndexedDB",
    ],
  },
  {
    id: "stocksphere",
    name: "StockSphere",
    summary:
      "An inventory system centered on explicit business ownership boundaries.",
    type: "SYSTEM",
    consumers: ["Inventory operators", "Business users"],
    status: "COMPLETED",
    deploymentStatus: "VERIFIED_LIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://stock-sphere-sable.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "StockSphere" },
    links: [
      {
        type: "WRITEUP",
        label: "StockSphere engineering book",
        url: "https://github.com/Mystify7777/stories/blob/29f4ac76a157bc233aeda3ffca60ddd285bca714/stories/stocksphere/README.md",
      },
    ],
    entryQuestion:
      "How do you prevent one business from seeing another's data?",
    thesis: "Business software succeeds by modeling ownership correctly.",
    engineeringIdentity: "Business Boundaries",
    maturity: { flagship: true },
    technologies: ["Java", "Spring Boot", "MySQL", "Docker", "React", "Vite"],
  },
  {
    id: "aquaveda-v0",
    name: "AquaVeda",
    summary:
      "The preserved SIH prototype that established the original problem space.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "ARCHIVED",
    deploymentStatus: "VERIFIED_LIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://aquaveda.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "AquaVeda" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    version: 0,
    predecessor: null,
    successor: "aquaveda-v1",
    technologies: ["React", "TypeScript", "Vite", "Tailwind CSS", "shadcn/ui"],
  },
  {
    id: "aquaveda-v1",
    name: "AquaVeda",
    summary:
      "A complete modular architecture following the original prototype.",
    type: "SYSTEM",
    consumers: ["AquaVeda application modules"],
    status: "DORMANT",
    deploymentStatus: "NOT_DEPLOYED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "AquaVeda2" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    technologies: ["React", "Vite", "Node.js", "Express", "MongoDB", "Leaflet"],
    version: 1,
    predecessor: "aquaveda-v0",
    successor: "aquaveda-v2",
  },
  {
    id: "aquaveda-v2",
    name: "AquaVeda",
    summary:
      "A production-oriented Next.js rebuild of AquaVeda in active development.",
    type: "APPLICATION",
    uiSurface: "Next.js application",
    status: "ACTIVE",
    deploymentStatus: "VERIFIED_LIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://aquaveda-v2-one.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "aquaveda-v2" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    version: 2,
    predecessor: "aquaveda-v1",
    successor: null,
    technologies: [
      "Next.js",
      "React",
      "TypeScript",
      "Express",
      "MongoDB",
      "Leaflet",
    ],
  },
  {
    id: "devlens",
    name: "DevLens",
    summary:
      "A developer diagnostics engine designed to make application architecture observable.",
    type: "LIBRARY",
    apiSurface: "Framework-agnostic diagnostics and consumer packages",
    packageManager: "npm",
    status: "ACTIVE",
    deploymentStatus: "NOT_APPLICABLE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "DevLens" },
    entryQuestion: "How do developers understand systems faster?",
    thesis: "Architecture should be observable.",
    engineeringIdentity: "Developer Observability",
    maturity: { inDevelopment: true },
    technologies: ["TypeScript", "React", "Vitest"],
  },
  {
    id: "mystify",
    name: "Mystify Observatory",
    summary:
      "A portfolio operating system presenting engineering work through controlled perspectives.",
    type: "SYSTEM",
    consumers: ["Recruiter", "Explorer", "Engineer"],
    status: "ACTIVE",
    deploymentStatus: "NOT_DEPLOYED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "Mystify" },
    entryQuestion: "Why does this portfolio exist?",
    thesis: "Truth exists before presentation.",
    engineeringIdentity: "Ontological Design",
    technologies: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Zustand",
      "Framer Motion",
    ],
  },
  {
    id: "shopstock",
    name: "ShopStock",
    summary:
      "An offline-first digital stock register for small physical shops, designed around reliable local inventory operations and recoverable history.",
    type: "APPLICATION",
    uiSurface: "Mobile-first PWA",
    apiSurface: "Node.js and Express inventory API",
    status: "ACTIVE",
    deploymentStatus: "VERIFIED_LIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://shopstock-beta.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "shopstock" },
    entryQuestion:
      "How can a small shop keep an accurate stock register without depending on a paper ledger or constant connectivity?",
    thesis:
      "Inventory software should preserve what happened, not merely overwrite what exists.",
    engineeringIdentity: "Event-Sourced Inventory",
    maturity: { inDevelopment: true },
    technologies: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "IndexedDB",
      "Dexie",
    ],
  },
  {
    id: "sweety",
    name: "Sweety",
    summary:
      "A glucose-tracking and care-coordination application with patient reports, doctor relationships, and administrative governance.",
    type: "APPLICATION",
    uiSurface: "Responsive web application",
    apiSurface: "Express API",
    status: "ACTIVE",
    deploymentStatus: "NOT_DEPLOYED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "sweety" },
    entryQuestion:
      "How can personal health tracking support a structured, consent-based care relationship?",
    thesis:
      "Health data access should follow explicit relationships and accountable authority.",
    engineeringIdentity: "Consent-Based Care",
    maturity: { inDevelopment: true },
    technologies: [
      "React",
      "TypeScript",
      "Vite",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Prisma",
      "Zod",
    ],
  },
  {
    id: "good-finds",
    name: "Good Finds",
    summary:
      "A community-driven product discovery concept that separates canonical products, marketplace listings, and member experiences.",
    type: "APPLICATION",
    status: "PLANNED",
    deploymentStatus: "NOT_DEPLOYED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "good-finds" },
    entryQuestion:
      "How can people make better purchasing decisions from transparent, attributable community experience?",
    thesis:
      "Product recommendations are only useful when their provenance and context remain visible.",
    engineeringIdentity: "Trustworthy Product Discovery",
  },
  {
    id: "word-wizards",
    name: "Word Wizards",
    summary:
      "A collaborative English-learning application with a structured learner journey, lesson catalogue, and progression through practice.",
    type: "APPLICATION",
    uiSurface: "Next.js web application",
    status: "ACTIVE",
    deploymentStatus: "NOT_DEPLOYED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "word-wizards" },
    entryQuestion:
      "How can learners progress through structured language practice with clear feedback?",
    thesis:
      "Learning experiences should make progression understandable and actionable.",
    engineeringIdentity: "Structured Learning Experiences",
    maturity: { inDevelopment: true },
    technologies: [
      "Next.js",
      "TypeScript",
      "Supabase",
      "Tailwind CSS",
      "Turborepo",
    ],
  },
];

const constraints: RegistryData["constraints"] = [
  {
    id: "cybershield:constraint-passive-trustscan",
    project: "cybershield",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "TrustScan is passive-only",
    type: "LEGAL",
    summary:
      "TrustScan is limited to passive checks: HTTP response headers, TLS certificates, DNS analysis, reputation lookups and public threat intelligence. Brute force, exploit attempts, intrusive scanning, authenticated penetration testing, credential probing and denial-of-service style traffic are restricted by policy. Evidence: authored policy. Source: https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/docs/security/TRUSTSCAN_POLICY.md",
    limit:
      "Any check beyond passive analysis needs a security review, a legal review, a policy update and a release note entry.",
  },
];
const tradeoffs: RegistryData["tradeoffs"] = [
  {
    id: "cybershield:tradeoff-ai-service",
    project: "cybershield",
    evidenceBasis: ["AUTHORED_DECISION", "VERIFIED_IMPLEMENTATION"],
    name: "Separate AI prediction service",
    summary:
      "The Express API calls a separate FastAPI prediction service through the AI_SERVICE_URL setting, so the AI service can be deployed independently.",
    exchange: { gained: "FLEXIBILITY", sacrificed: "SIMPLICITY" },
    status: "ACCEPTED",
    rationale:
      "Cost: runtime configuration and connectivity to the AI service become part of the product's correctness. Evidence: authored decision, with the service boundary present in the source (server/src/services/aiService.js, ai-service/). Sources: https://github.com/Mystify7777/stories/blob/master/stories/cybershield/engineering-decisions.md; https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/services/aiService.js",
  },
  {
    id: "cybershield:tradeoff-process-local-worker",
    project: "cybershield",
    evidenceBasis: ["VERIFIED_IMPLEMENTATION", "INTENDED_ARCHITECTURE"],
    name: "Process-local TrustScan worker",
    summary:
      "TrustScan jobs run in a background worker inside the API process, with atomic claims, idempotent report persistence, retries and recovery of queued or running jobs on restart. Concurrency and rate limits are enforced per process.",
    exchange: { gained: "SIMPLICITY", sacrificed: "FLEXIBILITY" },
    status: "REVISITING",
    rationale:
      "Inferred exchange: keeping the worker in-process favors deployment and operational simplicity at the current scale; the corresponding limitation is reduced flexibility for independent worker scaling and fleet-wide coordination. This is an architectural inference from the implementation, not a confirmed recollection of the original motivation. Limit: a multi-instance deployment needs an external queue and rate limiter for fleet-wide enforcement. A Redis-backed or otherwise distributed queue is planned and NOT implemented. Evidence: verified implementation (process-local worker) and intended architecture (distributed queue). Sources: https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/docs/engineering/TRUSTSCAN_ARCHITECTURE.md; https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/services/trustscan/trustScanWorker.js; https://github.com/Mystify7777/stories/blob/master/stories/cybershield/engineering-decisions.md",
  },
  {
    id: "cybershield:tradeoff-job-report-split",
    project: "cybershield",
    evidenceBasis: ["AUTHORED_DECISION", "VERIFIED_IMPLEMENTATION"],
    name: "Scan jobs and reports stored separately",
    summary:
      "TrustScan job state and completed report artifacts use separate persistence models (TrustScanJob, TrustScanReport) and distinct routes: authenticated history, and public read-only sharing.",
    exchange: { gained: "MAINTAINABILITY", sacrificed: "SIMPLICITY" },
    status: "ACCEPTED",
    rationale:
      "Inferred exchange: separate models keep execution lifecycle state independent from completed report artifacts, improving maintainability at the cost of a more complex persistence boundary and coordination between job completion and report creation. This is an architectural inference from the models/routes, not a confirmed recollection of the original motivation. Evidence: authored decision, with both models present in the source. Sources: https://github.com/Mystify7777/stories/blob/master/stories/cybershield/engineering-decisions.md; https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/models/TrustScanJob.js; https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/models/TrustScanReport.js",
  },
  {
    id: "devlens:tradeoff-sync-event-bus",
    project: "devlens",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Synchronous event bus",
    summary:
      "The event bus dispatches synchronously, with lightweight middleware, category and wildcard subscription filtering, and optional replay for late subscribers.",
    exchange: { gained: "SIMPLICITY", sacrificed: "FLEXIBILITY" },
    status: "ACCEPTED",
    alternatives: [
      "Bus without middleware",
      "Async dispatch",
      "Event priority, cancellation and bubbling",
    ],
    rationale:
      "Rejected: a bus without middleware, because every cross-cutting concern (deduplication, validation, persistence) would end up hardcoded in report(); async dispatch, because nearly all events are synchronous by nature and async plugins can opt in themselves; event priority, cancellation and bubbling for v0.1, for lack of a concrete use case. Evidence: authored decision (accepted ADR-0002); implementation not independently checked. Source: https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0002-event-bus.md",
  },
  {
    id: "devlens:tradeoff-minimal-event-store",
    project: "devlens",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Minimal event store with a larger buffer than the bus",
    summary:
      "The event store keeps a deliberately small API and gets history by subscribing to the bus with replay. It retains up to 10,000 events by default, against 1,000 for the bus replay buffer.",
    exchange: { gained: "MAINTAINABILITY", sacrificed: "FLEXIBILITY" },
    status: "ACCEPTED",
    rationale:
      "ID generation, timestamps, middleware and replay stay with the bus, not the store. Evidence: authored decision (accepted ADR-0004); the two default sizes are present in packages/core/src/constants.ts. Sources: https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0004-event-store.md; https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/packages/core/src/constants.ts",
  },
  {
    id: "devlens:tradeoff-network-completed-events",
    project: "devlens",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Network requests reported once, on completion",
    summary:
      "A network request produces one event, reported when the request settles. A redirect chain is one operation. A request that never settles, or is cut off by page teardown, produces no event.",
    status: "ACCEPTED",
    rationale:
      "Cost: in-flight and never-settling requests are not observed. The ADR leaves its open-questions section undecided. Evidence: authored decision (accepted ADR-0010); a network package exists, its behaviour was not checked. Source: https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0010-network-plugin.md",
  },
  {
    id: "devlens:tradeoff-session-import-in-panel",
    project: "devlens",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Session import lives in the panel",
    summary:
      "Importing a saved session is a panel-owned operation rather than a separate package. It restores a session without touching the event bus or the core event-construction contract, and a dedicated import package is explicitly deferred.",
    status: "ACCEPTED",
    rationale:
      "Evidence: authored decision (accepted ADR-0011, 2026-08-14); session import code is present in packages/panel and packages/core, behaviour not checked. Source: https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0011-session-import.md",
  },
  {
    id: "aquaveda-v2:tradeoff-new-repository",
    project: "aquaveda-v2",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Rebuild in a new repository instead of migrating",
    summary:
      "AquaVeda v2 is a reconstruction in a new repository, not a migration. Domain logic is preserved conceptually and everything else is redesigned.",
    exchange: { gained: "MAINTAINABILITY", sacrificed: "COST" },
    status: "ACCEPTED",
    alternatives: [
      "In-place migration",
      "Monorepo with legacy and v2 side by side",
    ],
    rationale:
      "Reason in the ADR: an in-place migration keeps the old structure by inertia, and the legacy repository mixes proven logic with abandoned experiments. Cost: environment variables, CI and deployment configuration start fresh; the legacy repository is kept as a specification and not extended. Evidence: authored decision (accepted ADR-0001). Source: https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0001-new-repository.md",
  },
  {
    id: "aquaveda-v2:tradeoff-express-api-service",
    project: "aquaveda-v2",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Express kept as a separate API service",
    summary:
      "The Next.js frontend talks over HTTP to a separate Express backend, which the ADR chose (Option B) over reversing the stack decision.",
    exchange: { gained: "RELIABILITY", sacrificed: "SIMPLICITY" },
    status: "ACCEPTED",
    rationale:
      "Reason in the ADR: reversing an explicit stack decision without a concrete problem to solve is change for its own sake, and the Express domain logic is already proven. Consequences: a typed API client, CORS configured for the Next.js origin, and jose instead of jsonwebtoken in the frontend so auth works on the Edge runtime. Evidence: authored decision (accepted ADR-0002); the repository has a server/ directory beside the Next.js app. Source: https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0002-backend-architecture.md",
  },
  {
    id: "aquaveda-v2:tradeoff-embedded-lifecycle-history",
    project: "aquaveda-v2",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Lifecycle history embedded in the parent document",
    summary:
      "Issue status history and Knowledge review history are embedded arrays on their parent documents, not separate collections.",
    exchange: { gained: "SIMPLICITY", sacrificed: "FLEXIBILITY" },
    status: "ACCEPTED",
    alternatives: [
      "Separate IssueStatusHistory collection",
      "Separate KnowledgeReview collection",
      "Flat resolvedBy, verifiedBy and reviewer fields",
      "Shared generic history collection",
    ],
    rationale:
      "Reason in the ADR: no independent query over history exists today, and a separate collection would add a query to every detail view. Cost: the Knowledge capacity assumption is a monitored commitment with named reconsideration conditions. Evidence: authored decision (accepted ADR-0005); Issue.statusHistory is present in server/src/models/Issue.js. Source: https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0005-embedded-lifecycle-history.md",
  },
  {
    id: "aquaveda-v2:tradeoff-conditional-lifecycle-writes",
    project: "aquaveda-v2",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Conditional atomic writes for lifecycle transitions",
    summary:
      "Issue and Knowledge state changes are written as conditional updates that match the expected current state, so two concurrent changes cannot both win.",
    exchange: { gained: "RELIABILITY", sacrificed: "SIMPLICITY" },
    status: "ACCEPTED",
    alternatives: [
      "Generic document-wide version field",
      "MongoDB multi-document transactions",
      "Application-level locking",
    ],
    rationale:
      "Cost: service code must use conditional updates, not a plain find-and-update, and must handle a distinct outcome for a state that changed underneath the caller. Evidence: authored decision (accepted ADR-0006); issue.service.js reads an expected status before changing state, the conditional write itself was not checked. Source: https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0006-conditional-atomic-lifecycle-transitions.md",
  },
  {
    id: "aquaveda-v2:tradeoff-governance-audit-outbox",
    project: "aquaveda-v2",
    evidenceBasis: ["AUTHORED_DECISION"],
    name: "Same-document outbox for governance audit events",
    summary:
      "Account-state transitions stage their audit event in the same document write, deliver it idempotently afterwards, and recover leftovers in a loop, so a committed transition always has its event or a durable intent.",
    exchange: { gained: "RELIABILITY", sacrificed: "SIMPLICITY" },
    status: "ACCEPTED",
    rationale:
      "Cost: a new operational surface (recovery loop, log signals, poison entries needing manual investigation), and an event-persistence failure no longer fails a committed transition. Evidence: authored decision (accepted ADR-0014, 2026-12-04); stageTransitionEvent is defined in server/src/services/governance-audit.js and called from account-governance.service.js, the recovery loop was not checked. Source: https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0014-durable-governance-audit-consistency.md",
  },
];

const observations: RegistryData["observations"] = [];

const patterns: RegistryData["patterns"] = [
  {
    id: "pat-01",
    name: "Category Integrity",
    statement:
      "Different kinds of truth must be kept separate so each can remain honest in its own domain.",
    source: "DERIVED",
    strength: 1,
  },
];

const discoveries: RegistryData["discoveries"] = [];

export const registryData: RegistryData = Object.freeze({
  projects: Object.freeze(projects),
  constraints: Object.freeze(constraints),
  tradeoffs: Object.freeze(tradeoffs),
  observations: Object.freeze(observations),
  patterns: Object.freeze(patterns),
  discoveries: Object.freeze(discoveries),
});
