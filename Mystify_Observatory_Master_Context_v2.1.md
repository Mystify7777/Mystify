# MYSTIFY OBSERVATORY — MASTER CONTEXT v2.1
<<<<<<< HEAD

**Status:** Implementation snapshot — registry foundation under reconciliation  
**Snapshot date:** 9 December 2026  
**Supersedes:** Master Context v2.0 (August 2026) as the current _state reference_  
=======
**Status:** Implementation snapshot — registry foundation under reconciliation  
**Snapshot date:** 9 December 2026  
**Supersedes:** Master Context v2.0 (August 2026) as the current *state reference*  
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
**Purpose:** Give an implementer or reviewer one accurate checkpoint for current implementation, architecture, registry state, approved decisions, proposals, dependencies, and next work.

> This is a state snapshot, not a replacement for the Constitution, locked Architecture Documents, Doc 4 (Schema), or issue-level specifications. Those remain the authorities for their respective domains. This document records current implementation state and flags conflicts instead of silently resolving them.

---

## 1. Executive summary

Mystify Observatory is a portfolio operating system that presents Aryan Kumar's engineering work through three visitor perspectives:

1. **Recruiter** — fast, evidence-backed evaluation.
2. **Explorer** — discovery of projects, relationships, and engineering knowledge.
3. **Engineer** — inspection of architecture, state, history, constraints, and tradeoffs.

Governing thesis:

> Truth exists before presentation.

Cross-project engineering principle:

> Category Integrity — different kinds of truth must remain separate so each can stay honest in its own domain.

The project has moved beyond planning-only work. The Recruiter foundation is implemented, and the shared Projects feature has a substantial but incomplete implementation. The registry layer and population are the current architectural bottleneck: the August planning snapshot's claimed population is not supported by the later repository audit, and the schema has conflicts between Master Context v2, Constitution/Doc 4, and implementation.

**Current priority:** reconcile schema authority and evidence-backed registry content before implementing deeper Engineer and Explorer surfaces. Do not build additional views on top of ambiguous data contracts.

## 2. Snapshot confidence and source precedence

Use the following status labels:

- **IMPLEMENTED / MERGED:** confirmed by a merge/review record.
- **PARTIAL:** code exists, but scope, acceptance criteria, or dependencies remain incomplete.
- **APPROVED:** explicit user or governing-document decision.
- **PROPOSED:** recommendation awaiting explicit approval.
- **UNRESOLVED:** evidence is absent, contradictory, or not independently verified.
- **DEFERRED:** intentionally postponed.

Source precedence:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
1. Constitution and governing locked Architecture Documents.
2. Locked Doc 4 schema and other domain-specific specifications, subject to explicit versioned amendments.
3. Approved issue/PR decisions and explicit user confirmations.
4. Master Context, as a state summary.
5. Implementation and repository evidence for what is actually shipped.
6. Wireframes for presentation intent; wireframes do not by themselves prove content is authored or implemented.

A conflict between sources requires an explicit ruling and versioned documentation. Do not choose whichever source is most convenient.

## 3. Current implementation status

<<<<<<< HEAD
| Area                                       | Status                                               | Notes                                                                                                                                                  |
| ------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Project identity, thesis, design direction | APPROVED                                             | Core philosophy and design language are established.                                                                                                   |
| Three visitor modes                        | APPROVED; PARTIAL implementation                     | Mode selector exists; Recruiter path is implemented; Explorer and Engineer remain placeholders.                                                        |
| Recruiter boot and evidence surface        | IMPLEMENTED / REVIEWED                               | PR #39 reviewed and approved against Issue #5.                                                                                                         |
| Recruiter registry-driven counts           | IMPLEMENTED                                          | Uses `getRegistryCounts()`; must never substitute planned counts for actual registry counts.                                                           |
| Shared Projects feature                    | PARTIAL                                              | Substantial view-model, depth, and evolution work exists in `src/features/projects/`; Issues #7/#8 were still open in the latest architectural review. |
| Registry types/schema                      | UNDER RECONCILIATION                                 | The old MC2 v1.0 schema conflicts with Doc 4 and implementation.                                                                                       |
| Registry population                        | IN PROGRESS / NOT TRUSTWORTHY AS PREVIOUSLY REPORTED | The August population counts are not supported by the later repository audit. Reconstruction is evidence-first.                                        |
| Relationship graph / reader                | NOT IMPLEMENTED                                      | Explicit typed relationships and read-only traversal are required before cross-project navigation.                                                     |
| Profile, Lab, Certifications apps          | NOT COMPLETE                                         | Shared-app strategy is approved; individual app specifications/implementations remain work.                                                            |
| Explorer mode                              | NOT IMPLEMENTED                                      | Mode-level spec exists in the older planning corpus, but required registries/content/integration are incomplete.                                       |
| Engineer / Engine Room                     | NOT IMPLEMENTED                                      | Wireframes/specification exist; foundation and content dependencies remain.                                                                            |
| Mystify project registry entry             | PARTIAL / SPECIAL CASE                               | A provisional `mystify` project record exists; do not treat it as a complete, validated entry.                                                         |
| Global Observatory startup                 | DEFERRED                                             | Keep separate from the Recruiter-specific boot sequence.                                                                                               |
| Assistant, mobile scope, final polish      | DEFERRED                                             | Do not pull into foundational work.                                                                                                                    |

### 3.1 Confirmed PR checkpoints

| PR  | Latest recorded state                  | Correct interpretation                                                                                                                                                                                                                           |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| #39 | Reviewed and approved                  | Recruiter implementation satisfies Issue #5 at reviewed head `03635ad...`; review summary reports green Quality workflow. Do not infer that all Recruiter workspace features are complete.                                                       |
| #52 | Merged                                 | Adds project-category-related records for ShopStock, Sweety, Good Finds, and Word Wizards.                                                                                                                                                       |
| #53 | Merged                                 | Adds `ProjectCategory` and `PLANNED`; does not complete schema reconciliation.                                                                                                                                                                   |
| #54 | Merged on 9 December 2026              | Corrects labels and adds canonical v1.0 fields compatibly. Re-audit the resulting registry implementation before relying on exact population totals.                                                                                             |
=======
| Area | Status | Notes |
|---|---|---|
| Project identity, thesis, design direction | APPROVED | Core philosophy and design language are established. |
| Three visitor modes | APPROVED; PARTIAL implementation | Mode selector exists; Recruiter path is implemented; Explorer and Engineer remain placeholders. |
| Recruiter boot and evidence surface | IMPLEMENTED / REVIEWED | PR #39 reviewed and approved against Issue #5. |
| Recruiter registry-driven counts | IMPLEMENTED | Uses `getRegistryCounts()`; must never substitute planned counts for actual registry counts. |
| Shared Projects feature | PARTIAL | Substantial view-model, depth, and evolution work exists in `src/features/projects/`; Issues #7/#8 were still open in the latest architectural review. |
| Registry types/schema | UNDER RECONCILIATION | The old MC2 v1.0 schema conflicts with Doc 4 and implementation. |
| Registry population | IN PROGRESS / NOT TRUSTWORTHY AS PREVIOUSLY REPORTED | The August population counts are not supported by the later repository audit. Reconstruction is evidence-first. |
| Relationship graph / reader | NOT IMPLEMENTED | Explicit typed relationships and read-only traversal are required before cross-project navigation. |
| Profile, Lab, Certifications apps | NOT COMPLETE | Shared-app strategy is approved; individual app specifications/implementations remain work. |
| Explorer mode | NOT IMPLEMENTED | Mode-level spec exists in the older planning corpus, but required registries/content/integration are incomplete. |
| Engineer / Engine Room | NOT IMPLEMENTED | Wireframes/specification exist; foundation and content dependencies remain. |
| Mystify project registry entry | PARTIAL / SPECIAL CASE | A provisional `mystify` project record exists; do not treat it as a complete, validated entry. |
| Global Observatory startup | DEFERRED | Keep separate from the Recruiter-specific boot sequence. |
| Assistant, mobile scope, final polish | DEFERRED | Do not pull into foundational work. |

### 3.1 Confirmed PR checkpoints

| PR | Latest recorded state | Correct interpretation |
|---|---|---|
| #39 | Reviewed and approved | Recruiter implementation satisfies Issue #5 at reviewed head `03635ad...`; review summary reports green Quality workflow. Do not infer that all Recruiter workspace features are complete. |
| #52 | Merged | Adds project-category-related records for ShopStock, Sweety, Good Finds, and Word Wizards. |
| #53 | Merged | Adds `ProjectCategory` and `PLANNED`; does not complete schema reconciliation. |
| #54 | Merged on 9 December 2026 | Corrects labels and adds canonical v1.0 fields compatibly. Re-audit the resulting registry implementation before relying on exact population totals. |
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
| #57 | Open at the 9 December 2026 checkpoint | Implements the standalone Profile App. Review identified unresolved provenance/content issues around `pat-01` and Category Integrity wording; the module is not yet mounted in `ObservatoryShell`. Do not treat Profile as user-facing complete. |

PR #54 was merged after the earlier architectural report checkpoint. PR #57 remains open. Issue #58 now tracks the remaining Projects mode integration/navigation work from #7/#8, with shell polish tracked separately in #56. Re-check GitHub before treating any PR or issue status as current; this table is a dated checkpoint, not a live status feed.

### 3.2 Recruiter implementation details

Reviewed PR #39 includes:

- Dedicated Recruiter boot flow, separate from global startup.
- Registry-derived boot content and quick-signal counts.
- Canonical identity content: name, role, institution, graduation year, thesis, engineering identity, education credential, and SIH credential.
- Evidence Card with identity, education, CGPA/SIH credential, thesis, Category Integrity, quick signals, Resume, Contact, and cross-project explanation.
- `getCategoryIntegrityExamples()` filters incomplete project records, requires thesis and engineering identity, and returns up to three examples.
- Resume downloads directly from `/resume.pdf`.
- Contact surface starts collapsed and does not claim delivery where no delivery system exists.
- Mode flow: `mode = null → ModeSelector → RecruiterBootSequence → RecruiterEvidenceCard`.
- Tests cover content, boot order/timing/cleanup, registry counts, evidence filtering/limit, resume path, and collapsed contact state.

Explicitly deferred by PR #39: global startup, full Recruiter workspace, flagship project cards, Projects App, Explorer/Engineer implementations, and final pixel conformance. Later Projects feature work partially addresses the shared Projects dependency, but does not retroactively change the PR #39 scope.

## 4. Approved architecture and module boundaries

### 4.1 Single truth, multiple presentations

- Three modes are interpretations of one Observatory, not three independent products.
- Modes change presentation and depth, never underlying truth or data.
- Shared applications use **one implementation across all three modes**.
- Permitted variation: naming, accent color, window chrome, typography emphasis, and depth/surfacing.
- Not permitted: separate content, functionality, or data models per mode.
- Presentation code must not write to registries.

### 4.2 Registry and graph responsibilities

Target boundary:

```text
Registry modules
  ├─ own node records
  └─ declare their owned outgoing typed relationships
              |
              v
Graph Layer
  ├─ derived, read-only relationship index
  ├─ reachability and reverse lookup
  └─ no domain meaning and no mutation authority
              |
              v
Destination Registry
  └─ resolves node meaning and canonical record data
              |
              v
Feature View Models / Apps
  ├─ resolve presentation models
  └─ apply mode depth and surfacing rules
```

- Registries own their nodes and declarations for outgoing relationships.
- Graph Layer owns connectivity/reachability, not semantic meaning.
- Destination registries resolve the meaning of returned node references.
- Traversal grants reachability, never mutation authority.
- Modes do not change topology or traversal legality.
- Relationship traversal is read-only.
- Do not encode relationships through ID-prefix conventions.

The proposed narrow interface is:

```ts
interface NodeRef {
  type: NodeType;
  id: RegistryId;
}

interface Edge<P = unknown> {
  type: EdgeType;
  from: NodeRef;
  to: NodeRef;
  payload?: P;
}

interface Reachable {
  edges: readonly Edge[];
  basis: "COMPLETE" | "PARTIAL" | "INSUFFICIENT";
  unresolved: readonly NodeRef[];
}

interface RelationshipReader {
  neighbors(
    from: NodeRef,
<<<<<<< HEAD
    q?: { edge?: EdgeType; direction?: "out" | "in" },
=======
    q?: { edge?: EdgeType; direction?: "out" | "in" }
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
  ): Reachable;
}
```

This interface is **proposed for explicit adoption/versioning**, not a claim that the Graph Layer already exists. It has no write methods and no mode parameter. `src/features/projects/depth.ts` remains responsible for mode depth. Explorer `REVEALS` activation is separate from ordinary relationship traversal.

### 4.3 Projects feature boundary

`src/features/projects/` is the shared Project View implementation, not a second registry or independent content database.

Known pieces from the latest architectural review:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Project view model.
- Mode/depth policy in `depth.ts`.
- Evolution presentation.
- Registry-backed project content.
- Empty-state handling.

The Engine Room must reuse this shared Projects feature and its canonical records. It must not duplicate project content.

### 4.4 Mode-specific truth rules

Engineer Mode distinguishes:

- `OBSERVED`: measured at runtime; must be live and never faked.
- `MODELED`: architectural/declared truth; never presented as measured.
- `SIMULATION`: explicitly labeled, stoppable, and never silently active.

State view conditions:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Deployed and running: live signals may be shown.
- Deployed but dormant: partial state, with the gap stated.
- Not deployed: architectural intent only.

Never render a not-deployed project as live. Current registry data does not provide runtime signals, so State views must honestly use modeled/partial states until real instrumentation exists.

### 4.5 Other governing architecture rules

- Only the Validation Engine may prevent a graph mutation.
- Validation → Activation → Consistency → Derivation; preserve this order.
- Traversal does not grant write authority.
- Every decision has one coordinating authority.
- If a fact is more honestly represented as a relationship, use the relationship.
- If authority is more honestly represented as ownership, use ownership.

The Validation Engine and full graph mutation path are not confirmed as implemented. Do not describe these constitutional rules as shipped runtime capabilities.

## 5. Registry schema and current population

### 5.1 The six registry domains

The six intended registries are:

1. Project
2. Constraint
3. Tradeoff
4. Observation
5. Pattern
6. Discovery

`EVOLVES_TO` is an approved semantic Project relationship preserving predecessor versions rather than replacing them.

### 5.2 Schema reconciliation: current ruling

**Do not treat Master Context v2 §6.1 as the sole current implementation schema.** Its fields conflict with the Constitution/Doc 4 and current code.

Examples of known conflict:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- MC2 Constraint fields include `severity`, `impact`, `response`, `review`, `cost`, and `nature`; Doc 4 rejects several of these and instead models constraint meaning through relationships.
- MC2 Tradeoff includes `alternatives`; Doc 4 excludes it, but the locked Engineer Level 1 Tradeoffs view requires at least one alternative.
- MC2 Observation is a prose fact with `occurred`, `context`, `evidence`; Doc 4/code uses typed subject, observer, timestamp, scope, provenance, and metadata.
- MC2 Pattern uses `MANUAL`; Doc 4/code uses `AUTHORED`, and the strength representation differs.
- Discovery confidence/status representations also differ between MC2 and Doc 4/code.

**Governing authority:** Constitution and locked Doc 4 take precedence unless the user approves a versioned amendment. MC2 is a state summary and must be amended to reflect that ruling.

### 5.3 Recommended schema v1.1 — PROPOSED, NOT APPROVED

The latest Issue #9 architectural review recommends:

**Constraint node**
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Follow Doc 4 §2.1 unchanged.
- Keep node identity and summary.
- Do not add `severity`, `impact`, `nature`, or `review`.
- Model project applicability through an `AFFECTS` relationship.
- Store per-project lifecycle status on the `AFFECTS` edge: `ACCEPTED | RESOLVED | DEFERRED | ONGOING`.
- Constraint response/cost should be derived from linked Tradeoffs; if no response Tradeoff exists, state honestly that no response is recorded.

**Tradeoff node**
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Follow Doc 4 §2.2, with proposed additive fields:
  - `alternatives: string[]` (at least one).
  - `cost?: string`.
- Lifecycle status proposed as `ACCEPTED | REVISITING | SUPERSEDED`; remove `VALIDATED` because validation is a Discovery-level claim.
- Preserve `exchange.gained` and `exchange.sacrificed`, with the invariant that they must differ.
- Do not add severity, impact, confidence, or category to the node.

**Relationship declarations**
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- `AFFECTS`: Constraint → Project; owned by ConstraintRegistry; carries per-project status.
- `RESPONSE_TO`: Tradeoff → Constraint; owned by TradeoffRegistry.
- `EMBODIED_BY`: Tradeoff → Project; owned by TradeoffRegistry.
- `DERIVED_FROM`: Observation → Pattern; owned by PatternRegistry per Doc 2 ownership definition.
- `SUPPORTED_BY`: supporting relationships for Discovery are owned by DiscoveryRegistry.

These are proposed changes pending explicit approval, MC2 v2.1, and a Doc 4 amendment entry. Do not implement the proposed schema merely because it appears here.

### 5.4 Population: corrected state

The August 2026 Master Context v2 claimed:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Project: 8
- Constraint: 8
- Tradeoff: 9
- Observation: 10
- Pattern: 1
- Discovery: 0

A later repository audit at commit `433908d` found:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Project records: 8, including three AquaVeda versions.
- Constraint records: 0.
- Tradeoff records: 0.
- Observation records: 0.
- Pattern records: 1 (`pat-01`, Category Integrity).
- Discovery records: 0.

The one Pattern record is currently `DERIVED` despite having zero supporting Observations. It is invalid under the stated invariant requiring evidence for a derived pattern. The repository has no validation engine currently enforcing that invariant.

**Therefore the earlier 8/9/10 population counts must not be repeated as actual registry counts.** They are unsupported by the later repository audit. PR #52/#53/#54 subsequently changed project-category/schema-related implementation, but a fresh post-merge code audit is required before publishing new exact totals.

Registry population must remain evidence-backed:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Constraints are conditions that restrict available decisions, not generic implementation requirements.
- Tradeoffs require a real decision, alternatives, rationale, and defensible gained/sacrificed exchange.
- Observations are pure facts: no conclusions, lessons, or interpretations.
- Conclusions belong in Discovery.
- Patterns derive from supporting Observation/Tradeoff evidence, not directly from a project list.
- Never create records merely to make every project look symmetrical.
- Candidate records remain candidates until the user confirms authorship/content.

### 5.5 Reconstruction work

Registry reconstruction is underway, beginning with CyberShield. Current recovered facts include:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- CyberShield evolved from a broad awareness/community/reporting concept toward TrustScan-centered passive trust intelligence.
- TrustScan V3 is passive-only; intrusive scanning, browser extension, scheduled monitoring, and team SaaS scope were excluded/deferred.
- Implemented signals include Google Safe Browsing, DNS, TLS, HTTP headers, and RDAP.
- The separate AI service, deterministic summaries, confidence-aware scoring, SSRF/redirect validation, bounded concurrency/timeouts, async jobs, read-only polling, leases/retries, and idempotent persistence are supported by implementation history.
- Missing/unavailable intelligence must reduce confidence, not be treated as evidence of maliciousness or safety.
- No budget and unreliable/incomplete external intelligence materially influenced design.
- A process-local worker was a practical complexity-constrained choice.

These facts are useful reconstruction evidence, but each still needs classification as a Constraint, Tradeoff, Observation, or implementation decision. Do not convert every fact into a registry node. Exact adoption/feedback metrics, formal provider comparisons, and proof that every lifecycle failure occurred in production remain unavailable or unresolved.

For other projects, authored content must be reconstructed and confirmed project by project. Wireframe text is not automatically authored registry content.

## 6. Project portfolio and identity

The August portfolio taxonomy listed:

<<<<<<< HEAD
| Project             | Role in portfolio                      | Thesis                                                      | Engineering identity    |
| ------------------- | -------------------------------------- | ----------------------------------------------------------- | ----------------------- |
| Mystify Observatory | Special flagship / portfolio container | Truth exists before presentation.                           | Ontological Design      |
| CyberShield         | Flagship                               | Trust decisions should be explainable.                      | Evidence Aggregation    |
| HaloTask Pro        | Flagship                               | Productivity software should survive interruption.          | Resilient Execution     |
| StockSphere         | Featured                               | Business software succeeds by modeling ownership correctly. | Business Boundaries     |
| AquaVeda            | Evolution chain: v0 → v1 → v2          | Information should become coordinated action.               | Coordinated Systems     |
| DevLens             | Active development                     | Architecture should be observable.                          | Developer Observability |
=======
| Project | Role in portfolio | Thesis | Engineering identity |
|---|---|---|---|
| Mystify Observatory | Special flagship / portfolio container | Truth exists before presentation. | Ontological Design |
| CyberShield | Flagship | Trust decisions should be explainable. | Evidence Aggregation |
| HaloTask Pro | Flagship | Productivity software should survive interruption. | Resilient Execution |
| StockSphere | Featured | Business software succeeds by modeling ownership correctly. | Business Boundaries |
| AquaVeda | Evolution chain: v0 → v1 → v2 | Information should become coordinated action. | Coordinated Systems |
| DevLens | Active development | Architecture should be observable. | Developer Observability |
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454

**Important portfolio caveat:** the profile README decision on 12 November 2026 placed Mystify in Portfolio / Early Experimental rather than Featured, with CyberShield, HaloTask Pro, and StockSphere as Featured. The registry later gained `flagship: true` on 5 December without a recorded rationale. This is a genuine classification conflict. Do not silently resolve it. The Recruiter product specification names Mystify, CyberShield, and HaloTask Pro as the three flagship cards; portfolio/profile classification and Recruiter card taxonomy must be reconciled explicitly.

AquaVeda evolution:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
```text
AquaVeda v0 (SIH prototype)
       |
    EVOLVES_TO
       v
AquaVeda v1 (modular MERN architecture, complete, undeployed)
       |
    EVOLVES_TO
       v
AquaVeda v2 (Next.js rebuild, active development)
```

Deployment claims and URLs must be rechecked against live deployments before they are shown as current. The December registry audit identified mismatched CyberShield and HaloTask deployment URLs and missing StockSphere live URL in registry data.

## 7. Outstanding workstreams and dependencies

### Priority 0 — Registry/schema reconciliation

1. Resolve document precedence and approve/reject proposed schema v1.1 changes.
2. Publish MC2 v2.1 and the corresponding Doc 4 amendment entry only after approval.
3. Audit actual current `types.ts`, `data.ts`, getters, and tests after PR #54's merge.
4. Replace ID-prefix relationship conventions with explicit typed relationship declarations.
5. Implement the read-only RelationshipReader / graph index after the contract is approved.
6. Reconstruct registry content from authored decisions and evidence; CyberShield first.
7. Resolve `pat-01` validity by supplying supporting Observations or explicitly reclassifying it as AUTHORED under the governing schema.
8. Recompute counts from actual registry data; never hardcode planning counts.

Dependencies:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Schema ruling blocks typed Constraint/Tradeoff views.
- Authored records block History, Constraints, Tradeoffs, and evidence-backed Category Integrity.
- Relationship layer blocks cross-project traversal and recurring-constraint analysis.
- Pattern evidence blocks a valid derived Category Integrity node.

### Priority 1 — Shared Projects feature completion

Issues #7/#8 are substantially implemented but were still open in the latest architectural review.

Complete the Projects feature as the shared content surface:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- project overview and architecture;
- Tradeoffs;
- Constraints;
- Observations/history;
- conditional evolution chain;
- mode depth and empty-state behavior;
- cross-links through the RelationshipReader.

Do not duplicate Project content in Engineer Mode.

### Priority 2 — Engineer / Engine Room

Build after the data and relationship foundation is trustworthy.

Recommended sequence from the latest architectural review:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
1. Engineer workspace and per-mode shell configuration.
2. Constraints and Tradeoffs views (once schema/content is approved).
3. History, reusing AquaVeda's evolution chain.
4. State, honestly showing modeled/partial conditions until live runtime signals exist.
5. Structure, only after a subsystem/component data model and Structure spec exist.

Level 1 tab order remains:
`Structure / State / History / Constraints / Tradeoffs`.

Level 2 requires subsystem data. A representative CyberShield Threat Engine example exists in the wireframe, but no canonical subsystem/component schema currently exists.

### Priority 3 — Explorer

Explorer depends on Engineer work per the current planning sequence and also requires:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Entity and Sector registries (defined in Doc 4 but absent from current RegistryData);
- Discovery population;
- authored discovery content;
- RelationshipReader;
- session-local discovery state.

Discovery state must not write back into the canonical registry.

### Priority 4 — Shared apps and remaining shell work

The shared-app strategy is approved: one implementation, three presentations.

Planned specification/build order:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
1. Projects App — highest priority and dependency for Recruiter project navigation.
2. Profile App — identity, timeline, engineering philosophy, resume, contact.
3. Lab — experiments and discovery-oriented content.
4. Certifications — content-oriented, lowest dependency.

The older August order placed shell primitives, shell systems (Status Bar, Dock, Window Manager, Notifications), and navigation (Command Palette, Observatory Index) before the apps. Current implementation must be audited before assuming those are all still unbuilt.

### Priority 5 — Mystify registry entry

Mystify is a special case: portfolio, graph, OS, knowledge base, flagship/container. A provisional record already exists, so this is a correction/completion task, not a first creation.

Confirmed identity fields:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Thesis: `Truth exists before presentation.`
- Entry question: `Why does this portfolio exist?`
- Engineering identity: `Ontological Design`

Unresolved:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- `signal` and `capability` definitions/values.
- `type` and `consumers` semantics.
- Actual deployment status.
- Flagship classification conflict.
- Evidence-backed Category Integrity relationship.
- Whether any Mystify-specific constraints/tradeoffs exist (do not invent them).

Issue #14 acceptance requires unknown fields to remain explicitly unknown rather than fabricated. It also requires use of the same Project Registry API and generic Project View Engine.

### Priority 6 — Polish and deferred systems

- Global Observatory startup sequence.
- Assistant personality.
- Mobile scope ("Observatory Launcher, not desktop compressed").
- Final visual/wireframe conformance.
- Hidden subsystems and AI entities.
- Final integration pass.

Do not allow these to displace schema, content, and shared Projects dependencies.

## 8. Approved decisions versus proposals

### Approved / governing

- One Observatory, three visitor modes.
- Mode changes presentation/depth, not truth/data.
- Shared apps have one implementation across modes.
- Registry is canonical domain data; presentation does not write to it.
- Recruiter boot is distinct from global startup.
- Recruiter counts are registry-derived; no fabricated values.
- `OBSERVED`, `MODELED`, and `SIMULATION` must remain distinct.
- No fake live metrics.
- Projects feature is shared; Engine Room must reuse it.
- Mystify's missing registry information must remain unknown until supported.
- Do not invent Mystify constraints/tradeoffs.
- Observations are pure facts; conclusions belong in Discovery.
- Derived Patterns require evidence.
- Traversal does not grant mutation authority.

### Proposed / requires explicit approval

- The exact v1.1 Constraint/Tradeoff schema amendments described in §5.3.
- The explicit typed edge declaration model and RelationshipReader interface.
- The resolution that Graph Layer owns reachability and destination registries own meaning, as a versioned close to the deferred Q2.
- The revised portfolio classification for Mystify (reconcile README/profile tier with registry `flagship` and Recruiter card taxonomy).
- Any candidate CyberShield or other project registry record not yet confirmed by the user.
- Any reclassification or repair of `pat-01`.

### Unresolved / do not assume

- Final canonical schema where Doc 4 and MC2 conflict.
- Current exact registry counts after PR #52/#53/#54 changes.
- Authorship and final wording of historical constraints/tradeoffs/observations.
- Mystify signal, capability, type, consumers, and deployment.
- Structure/subsystem data model.
- Reference traversal and graph implementation state.
- Mobile scope and Assistant personality.

## 9. Implementation and PR review rules

For every implementation task:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
1. Define the bounded system and its owning module.
2. Identify canonical data/state ownership.
3. Reuse existing shared modules instead of duplicating them.
4. Implement the smallest coherent slice.
5. Review actual diff and relevant surrounding code.
6. Verify behavior against approved issue/spec, not only PR description.
7. Run proportionate tests and quality checks.
8. Update documentation only where the change alters a contract or current state.

For PR reviews:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Inspect actual diff, surrounding code, tests, and CI.
- Separate blockers/regressions from non-blocking polish.
- Do not invent requirements.
- Do not approve based only on a green workflow.
- Do not block on minor scaffold/documentation issues when they do not affect the accepted behavior.
- Keep portfolio-level security/testing proportionate; prioritize correctness at architectural boundaries and user-visible behavior.

For AI-assisted implementation:
`Architecture → Prompt → Generate → Review → Validate → Integrate → Optimize`

Never delegate system architecture to a vague prompt. Keep each implementation prompt scoped to a module, state owner, locked contracts, forbidden scope creep, and required validation.

## 10. Immediate build order

```text
1. Resolve schema/document precedence and approve v1.1 amendments
2. Audit current registry code after PR #54 status is verified
3. Reconcile Project/Constraint/Tradeoff/Observation/Pattern types
4. Implement explicit relationships + read-only RelationshipReader
5. Reconstruct and populate defensible records (CyberShield first)
6. Repair/validate Category Integrity evidence
7. Complete shared Projects feature
8. Engineer workspace and Level 1 views
9. Explorer integration and Discovery/Entity/Sector population
10. Profile → Lab → Certifications app specifications/implementation
11. Mystify registry completion after Projects App contract is stable
12. Polish, mobile, Assistant, final integration
```

This is a dependency order, not a claim that all earlier shell work must be restarted.

## 11. Wireframe reference

The uploaded **Locked Wireframe, 7 pages** remains a visual reference, not proof of implementation or authored registry content.

- Page 1: intro/morph sequence, mode selector, Recruiter workspace.
- Page 2: Recruiter detail surfaces, cross-mode/status-bar layouts.
- Page 3: Explorer and Engineer status-bar concepts; Observatory Dock.
- Page 4: Window Manager, Notifications, Command Palette.
- Page 5: Explorer Environment, Observatory Index, Entity System.
- Page 6: Discovery Mechanics, Explorer Terminal, Engineer Room Level 0.
- Page 7: Engineer Room Level 1 and additional inspection surfaces.

Wireframe labels and example records must be treated as illustrative unless independently confirmed as authored facts. In particular, wireframe constraint/tradeoff examples and runtime metrics must not be copied into registries without evidence and user confirmation.

## 12. Change control

Master Context is the architectural checksum for implementation.

When a change conflicts with this snapshot:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- If implementation violates an approved decision, fix the implementation.
- If new evidence or an explicit user decision changes the architecture, update the relevant governing document and increment the Master Context version.
- Never silently change schema, ownership, relationship semantics, mode truth, or portfolio classification.

Every future update should record:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- date/version;
- changed decision or state;
- evidence/source;
- whether it is approved, proposed, or unresolved;
- affected modules/issues/PRs.

---

## Provenance and known limitations

This snapshot consolidates:
<<<<<<< HEAD

=======
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
- Master Context v2.0 (August 2026).
- Locked Wireframe PDF (7 pages).
- PR #39 review summary.
- December 2026 registry-entry evidence audit (Parts A + B).
- December 2026 Issue #9 architectural decision report.
- December 2026 PR #52/#53/#54 status captured in recent project context.
- December 9 CyberShield reconstruction context.

<<<<<<< HEAD
It does **not** claim a fresh checkout or live GitHub verification of the repository at the exact snapshot timestamp. PR #54 and post-audit registry totals require re-verification before implementation decisions rely on them.
=======
It does **not** claim a fresh checkout or live GitHub verification of the repository at the exact snapshot timestamp. PR #54 and post-audit registry totals require re-verification before implementation decisions rely on them.
>>>>>>> 79917fe976c0dadbe0cdf9335d3de56d66f95454
