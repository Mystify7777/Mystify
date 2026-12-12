# Content and evidence audit (#74)

**Date:** 12 December 2026 · **Registry audited:** `master` at `5859aca` · **Sources:** the public project repositories and the `stories` repository, read at the revisions below. Nothing was run, deployed or fetched live. Deployment status is what the owner has confirmed; the audit itself checked none of it.

Repositories read: CyberShield `a599a1a`, Halotask-Pro `07a135b`, StockSphere `12a9d85`, AquaVeda `ce4b4b9`, AquaVeda2 `7a6ba4c`, aquaveda-v2 `cb21070`, devlens `6b5e2e1`, shopstock `761bc8a`, sweety `33b891a`, good-finds `5db18a0`, word-wizards `9889c9a`, stories `c0f8b57`.

## Summary

- Every record has an explicit `deploymentStatus`: four `VERIFIED_LIVE` (owner-checked), two `URL_RECORDED`, five `NOT_DEPLOYED`, one `NOT_APPLICABLE` (DevLens).
- The registry now holds 1 constraint and 12 tradeoffs across three projects (CyberShield, DevLens, AquaVeda v2), all owner-approved, each with a source link. Observations are still empty.
- AquaVeda v1 now points at the `AquaVeda2` repository and is recorded as `DORMANT` and not deployed, per the owner (hiatus; deployment deferred; mostly complete except UI polish).
- Unresolved: CyberShield contribution wording.

## Changes in this PR

| Change                                                                                                                                                 | Evidence                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `deploymentStatus` on all 12 records                                                                                                                   | Owner confirmation, repo docs and config                                                       |
| HaloTask Pro repository `Halotask-Pro`; URL `https://halotask-pro.vercel.app`                                                                          | Owner confirmed canonical URL; the old repository name does not exist on GitHub                |
| ShopStock deployment `https://shopstock-beta.vercel.app`, status `URL_RECORDED`                                                                        | Owner confirmed it is deployed; liveness not checked                                           |
| Sweety, Word Wizards, Mystify Observatory set `NOT_DEPLOYED`                                                                                           | Owner confirmation                                                                             |
| Good Finds: removed `maturity.inDevelopment`; stays `PLANNED` and `NOT_DEPLOYED`                                                                       | Owner confirmed it is only planned                                                             |
| AquaVeda v1 repository `AquaVeda` → `AquaVeda2`; stack React, Vite, Node.js, Express, MongoDB, Leaflet; status `COMPLETED` → `DORMANT`; `NOT_DEPLOYED` | Owner gave the repository, status and deployment; `client/package.json`, `server/package.json` |
| Other stacks: CyberShield (+ Vite, Python, FastAPI), StockSphere (+ React, Vite), AquaVeda v0 (React, TypeScript, Vite, Tailwind CSS, shadcn/ui)       | `package.json`, `requirements.txt`                                                             |
| 1 CyberShield constraint, 3 CyberShield tradeoffs, 4 DevLens tradeoffs, 5 AquaVeda v2 tradeoffs                                                        | Owner approved; policy docs and accepted ADRs linked in each record                            |
| Tests: tier counts, empty-state tests moved to HaloTask Pro, Lab linked-summary assertion, new `evidence.test.ts`                                      |                                                                                                |

Side effect 1: `DORMANT` is the registry's term for hiatus, and the Lab treats it as deferred work. AquaVeda v1 therefore now appears in the Lab's Deferred lane (previously it was counted as finished work), the Lab's "finished work elsewhere" count drops from 3 to 2, and the Projects index labels v1 "Dormant". The Lab tests were updated to match.

Side effect 2: with `inDevelopment` removed, Good Finds leaves the "Active development" group and appears among the untiered projects (4 development projects, 2 untiered).

## Deployment status

`VERIFIED_LIVE` is used only where the owner checked the site. `URL_RECORDED` means a deployment is recorded but nobody has confirmed it is up.

| Project             | Status         | Basis                                                            |
| ------------------- | -------------- | ---------------------------------------------------------------- |
| CyberShield         | VERIFIED_LIVE  | Owner checked                                                    |
| HaloTask Pro        | URL_RECORDED   | Owner chose the canonical URL only; not confirmed live           |
| StockSphere         | VERIFIED_LIVE  | Owner checked                                                    |
| AquaVeda v0         | VERIFIED_LIVE  | Owner checked                                                    |
| AquaVeda v1         | NOT_DEPLOYED   | Owner: deployment deferred; project on hiatus (status `DORMANT`) |
| AquaVeda v2         | VERIFIED_LIVE  | Owner checked                                                    |
| DevLens             | NOT_APPLICABLE | Library; see distribution below                                  |
| Mystify Observatory | NOT_DEPLOYED   | Owner confirmation (release work is tracked in #19)              |
| ShopStock           | URL_RECORDED   | Owner confirmed it is deployed; liveness not checked             |
| Sweety              | NOT_DEPLOYED   | Owner confirmation                                               |
| Good Finds          | NOT_DEPLOYED   | Owner confirmation; the repo has no application code             |
| Word Wizards        | NOT_DEPLOYED   | Owner confirmation                                               |

**DevLens distribution:** an npm release is planned and the packages are **not yet published**. The registry has no distribution field, so this is recorded here only.

## The "Across six projects" statement

Added in #39 (28 Aug 2026) and removed in `6b850fb` (11 Dec 2026). No six-project basis exists in code or history: the examples card showed three projects, and the registry has no observations behind Category Integrity. Current copy calls it a candidate pattern. The old wording should not return without an auditable list of six.

## Contribution wording

The registry has no contribution field, and none was added for this. Owner-confirmed wording, for use when one exists:

| Project      | Wording                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| Word Wizards | "I led the team."                                                                                         |
| AquaVeda v0  | "SIH team project; I contributed as a team member."                                                       |
| AquaVeda v2  | "I rebuilt the platform using Next.js."                                                                   |
| CyberShield  | **Not supplied. Individual contribution remains unconfirmed**; it is not inferred from commit authorship. |

## Decision records in the registry

All are owner-approved. Each record carries its evidence label and source links. "Implementation" notes say what I saw in the code; where a behaviour was not checked, the record says so.

### CyberShield (`a599a1a`)

| Record                                  | Type               | Evidence                                                                   | Sources                                                                                                                                                                                                                                                                                                  |
| --------------------------------------- | ------------------ | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passive-only TrustScan                  | Constraint (legal) | Authored policy                                                            | [TRUSTSCAN_POLICY.md](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/docs/security/TRUSTSCAN_POLICY.md)                                                                                                                                                        |
| Separate AI prediction service          | Tradeoff           | Authored decision; boundary present in source                              | [stories](https://github.com/Mystify7777/stories/blob/master/stories/cybershield/engineering-decisions.md), [aiService.js](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/services/aiService.js)                                                    |
| Process-local TrustScan worker          | Tradeoff           | Verified implementation; **distributed queue is planned, not implemented** | [architecture](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/docs/engineering/TRUSTSCAN_ARCHITECTURE.md), [worker](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/services/trustscan/trustScanWorker.js) |
| Scan jobs and reports stored separately | Tradeoff           | Authored decision; both models present                                     | [TrustScanJob](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/models/TrustScanJob.js), [TrustScanReport](https://github.com/Mystify7777/CyberShield/blob/a599a1a6a23c44d79f9d258b90e2ec5f312169c3/server/src/models/TrustScanReport.js)             |

### DevLens (`6b5e2e1`, accepted ADRs)

| Record                                                                                                     | Source                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Synchronous event bus (alternatives: no middleware, async dispatch, priority and cancellation)             | [ADR-0002](https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0002-event-bus.md)      |
| Minimal event store with a larger buffer than the bus (10,000 vs 1,000; sizes confirmed in `constants.ts`) | [ADR-0004](https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0004-event-store.md)    |
| Network requests reported once, on completion; no event for requests that never settle                     | [ADR-0010](https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0010-network-plugin.md) |
| Session import lives in the panel, not a separate package                                                  | [ADR-0011](https://github.com/Mystify7777/devlens/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/docs/adr/0011-session-import.md) |

Not entered: **ADR-0013 (React integration)**. The ADR records that its package did not exist when it was accepted, and a record could imply the decision was implemented. The DevLens README's test count (879) was not re-run, so no test figure is recorded.

### AquaVeda v2 (`cb21070`, accepted ADRs)

| Record                                                                                                     | Source                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rebuild in a new repository instead of migrating (alternatives: in-place migration, side-by-side monorepo) | [ADR-0001](https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0001-new-repository.md)                           |
| Express kept as a separate API service                                                                     | [ADR-0002](https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0002-backend-architecture.md)                     |
| Lifecycle history embedded in the parent document (four alternatives rejected)                             | [ADR-0005](https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0005-embedded-lifecycle-history.md)               |
| Conditional atomic writes for lifecycle transitions (version field, transactions, locking rejected)        | [ADR-0006](https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0006-conditional-atomic-lifecycle-transitions.md) |
| Same-document outbox for governance audit events (accepted 2026-12-04)                                     | [ADR-0014](https://github.com/Mystify7777/aquaveda-v2/blob/cb21070baf82d952e76fd914ffd3b76517eeaaa2/docs/adr/ADR-0014-durable-governance-audit-consistency.md)     |

Implementation checks: `server/` exists beside the Next.js app; `Issue.statusHistory` is in the Issue model; `stageTransitionEvent` is defined and called in the server. The conditional write in ADR-0006 and the recovery loop in ADR-0014 were not checked.

### How exchange and status were chosen

The registry's vocabulary is fixed: performance, simplicity, cost, flexibility, maintainability, reliability. `status` is `ACCEPTED` where an ADR says Accepted, and `REVISITING` for the process-local worker, because its distributed queue is planned. `exchange` is **this audit's reading** of the costs each source states, not a quote:

- Where a source names a cost that fits the vocabulary (AI service, event bus, AquaVeda v2 ADRs), the pair follows it.
- For the process-local worker and the job/report split, the sources state the limit or the structure but not the gain, so those pairs are the weakest. The worker's "sacrificed flexibility" stands in for "cannot scale past one instance without a new queue"; the vocabulary has no scalability term.
- Network completion events and session import have **no exchange**, because their ADRs name no cost the vocabulary covers.

Please review the pairs before treating them as the owner's own statements.

## Reviewed, not entered

HaloTask Pro and ShopStock have not been approved for entry.

**HaloTask Pro** ([engineering decisions](https://github.com/Mystify7777/stories/blob/master/stories/halotask-pro/engineering-decisions.md), repo `docs/logs.md`, `docs/context.md`). The stories file calls itself a chronology, not proof that features were complete, tests passed or deployments were healthy. I read it and the log lines named below; I did not open each commit.

| Candidate                                                                                                                                                                               | Kind                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Email reminders use durable delivery claims and an at-most-once policy after ambiguous provider outcomes; exactly-once delivery is listed as not guaranteed (PR #68, `docs/context.md`) | Tradeoff, authored decision                                             |
| Offline queue replay is bound to the session; JWT token versioning revokes sessions after password reset (commit `1f9dbee`)                                                             | Tradeoff, authored decision                                             |
| Growth Tree XP and the awarded-task ledger are server-authoritative with atomic awards (commit `e95ba08`)                                                                               | Tradeoff, authored decision                                             |
| Offline mutations are local-first IndexedDB transactions with coalescing and base-state conflict checks (issues #57, #61)                                                               | Tradeoff, authored decision                                             |
| After moving AI task parsing to a newer model, the log says validation against the live provider was still needed (`docs/logs.md`)                                                      | Possible observation or limit; needs the owner's account of the outcome |

**ShopStock** (`docs/ARCHITECTURE.md`; there are no ADRs). The document states binding patterns and reasons.

| Candidate                                                                                                        | Kind                                                                                         |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Stock events are authoritative; `Product.quantity` is a materialized projection, not a second source of truth    | Tradeoff, authored decision                                                                  |
| Cost and margin are derived, not stored, to avoid drift                                                          | Tradeoff, authored decision                                                                  |
| Product state and its change events must commit in one transaction; schema migrations are mandatory from day one | Constraints or tradeoffs, authored decisions (intended contract; implementation not checked) |

No sourced Observation turned up in any reviewed material, so Observations stay empty.

## Still unresolved

1. **CyberShield contribution:** wording not supplied; commit history shows other contributors, but no role is inferred.

## Resolved by the owner

- **AquaVeda v1:** repository `AquaVeda2`; deployment deferred; status hiatus ("abandoned but mostly complete, UI polish left"). The README warning in `AquaVeda2` that sign-in is broken because of an SMTP/Resend conflict is stale and was not used.
