# Explorer Lore, Discovery & Exploration Research Proposal

**Status:** Research proposal — not approved as canon  
**Issue:** [#115](https://github.com/Mystify7777/Mystify/issues/115)  
**Prepared:** 12 December 2026  
**Repository baseline inspected:** current `master` at time of research  
**Design authority:** Locked Wireframe, especially pages 5–6; current Constitution and current product brief take precedence where they define truth.

> This document separates established Observatory material from interpretation and proposed additions. Nothing in the proposed section should be presented as existing canon until the owner approves it.

## 1. Executive recommendation

Build Explorer as a **curiosity-led map of real work and real engineering knowledge**, not as a game layered over a portfolio.

**Owner decisions recorded (13 December 2026):** terminology = exploration outcomes (approved); all five proposed areas (approved); no new entity/lore content under Issue #115 (approved); the separately specified Knight/Fairy work in the current product brief remains unaffected; visitor-local `localStorage` history with clear-history (approved); AquaVeda evolution is the first discovery path (approved). HaloTask's earlier-to-current evolution is added as a second candidate, pending source review before it becomes discovery content.

The central loop should be:

1. **Notice** a contextual signal in the Observatory.
2. **Investigate** a project, entity, relationship, or engineering story.
3. **Understand** a real connection or piece of evidence.
4. **Keep a trace** so the visitor can revisit what they found.
5. **Choose the next path** freely.

The visitor should feel that the Observatory has depth and continuity. The system must not manufacture mystery by hiding essential portfolio information, inventing facts, or making the visitor grind for access.

**Recommendation:** no points, leaderboards, streaks, daily rewards, random loot, countdowns, or completion pressure. Use meaningful revelations, optional contextual notes, and a lightweight personal discovery log instead.

## 2. Source review and evidence boundary

### 2.1 Current repository material inspected

- `Documentation/CONSTITUTION_PART_I_IDENTITY.md`
- `Documentation/CONSTITUTION_PART_VI_EPISTEMOLOGY.md`
- `Documentation/CONSTITUTION_PART_VII_TRAVERSAL.md`
- `Documentation/CONSTITUTION_PART_VIII_ENVIRONMENT.md`
- `Documentation/CONSTITUTION_PART_IX_INTERPRETATIONS_AND_SURFACES.md`
- `Documentation/CONSTITUTION_PART_XI_GLOSSARY.md`
- `Observatory Core Docs/Observatory/observatory-doc1-ontology.md`
- `Observatory Core Docs/Observatory/observatory-doc2-registry.md`
- `Observatory Core Docs/Observatory/observatory-doc4-schema.md`
- `docs/MYSTIFY_OBSERVATORY_CURRENT_BRIEF.md`
- `src/features/explorer/README.md`
- `src/features/explorer/explorer-model.ts`
- `src/features/explorer/explorer-experience.tsx`
- `src/data/registry/data.ts`
- `src/data/registry/types.ts`

The brief is version 1.2 and carries an older repository snapshot, so implementation details in it must be refreshed against current code before implementation work is assigned.

### 2.2 Locked wireframe review

The seven-page locked wireframe contains the following Explorer-specific visual and interaction references:

- **Page 5 — Explorer Environment:** a starfield-oriented environment with a left-side navigation/area rail, central discovery space, right-side contextual information, the shared Observatory status surface, and a visible application dock. The composition suggests exploration through places and contextual signals rather than a conventional project catalogue alone.
- **Page 5 — Observatory Index:** a topology-oriented index showing connected nodes and groups. This is more than a list of links: it is a visual way to understand what exists and what is connected.
- **Page 5 — Entity System:** entity concepts and entity presentation are shown as part of the environment. This is a design reference, not evidence that specific entities or characters have already been authored.
- **Page 6 — Discovery Mechanisms:** discovery categories, reveal conditions, and progression-like states are sketched. Treat these as interaction proposals, not approved canon or proof that a reward economy should exist.
- **Page 6 — Explorer Terminal:** a dense, inspectable surface for querying and navigating Observatory material. It should remain optional and must not become the only way to reach content.

The wireframe communicates atmosphere, orientation, and discoverability. It does not establish the factual identity of any fictional location, entity, event, or hidden story.

### 2.3 External research reviewed

The research supports a restrained approach:

- Liu, Santhanam, and Webster's _Towards Meaningful Engagement_ argues that gameful information systems should balance instrumental and experiential outcomes, rather than adding game elements for their own sake. [Research paper](https://idsdl.csom.umn.edu/c/share/TowardsMeaningfulEngagementNov11.pdf)
- Nicholson's _A RECIPE for Meaningful Gamification_ emphasizes reflection, exposition, choice, information, and meaningful connection to the real-world subject. It is a better fit here than points and badges. [Book chapter / research source](https://meson.press/wp-content/uploads/2015/03/9783957960016-rethinking-gamification.pdf#page=300)
- The 2019 _Guide for Game-Design-Based Gamification_ treats discovery, feedback, open decision space, learning through trial and error, and progress assessment as separate design dimensions. This supports optional paths and clear feedback, but does not require a reward economy. [Informatics paper](https://www.mdpi.com/2227-9709/6/4/49)
- The Decision Lab's discussion of ethical behavioral design recommends transparency about the purpose of behavioral mechanics and preserving user autonomy. [Ethical design overview](https://thedecisionlab.com/insights/technology/design-is-becoming-behavioral-heres-how-to-ethically-implement-gamification)

These sources inform design recommendations; they do not establish Observatory canon.

## 3. Canon inventory

### 3.1 Established by current authored material

| Concept                       | What is established                                                                                                                    | Source / implication                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Observatory                   | One shared environment containing applications and systems.                                                                            | Constitution Part I, Articles 1–4.               |
| Three interpretations         | Recruiter establishes trust; Explorer cultivates presence and discovery; Engineer reveals structural truth. They share one reality.    | Constitution Part I and Part IX, Articles 77–88. |
| Explorer purpose              | Discovery, habitation, and awareness. Mystery serves understanding; progression is subordinate to presence.                            | Constitution Part IX, Article 80.                |
| Discovery                     | Discoveries are evidence that reveal truths that already exist. They increase understanding rather than progression.                   | Constitution Part VIII, Article 64.              |
| Entities                      | Entities are manifestations of environmental truth and act as evidence. They are explicitly not rewards, mascots, characters, or lore. | Constitution Part VIII, Article 65.              |
| Environmental reactions       | Reactions should be subtle and cultivate presence rather than instruct or perform spectacle.                                           | Constitution Part VIII, Articles 66–76.          |
| Awareness                     | Environmental awareness must not imply that the Observatory is conscious, a person, or an autonomous agent.                            | Constitution Part VIII, Article 72.              |
| Continuity                    | Patterns, discoveries, and traces may persist to strengthen presence and understanding.                                                | Constitution Part VIII, Article 73.              |
| Observatory Index             | Represents topology, navigation, discovery, environmental awareness, and entity interaction; it is not merely a menu.                  | Constitution Part IX, Article 85.                |
| Topology                      | Connectivity grants reachability, not meaning, truth, or authority.                                                                    | Constitution Part VII, Articles 45–61.           |
| Project truth                 | Project Registry owns project facts; Explorer reads and presents those facts but cannot redefine them.                                 | Registry architecture Doc 2.                     |
| Current project corpus        | 12 project records; AquaVeda v0 → v1 → v2 is an explicit version chain.                                                                | `src/data/registry/data.ts`.                     |
| Current discovery records     | The discoveries array is empty. No discovery record is currently authored in the runtime registry.                                     | `src/data/registry/data.ts`.                     |
| Current entity/sector records | No runtime entity or sector registry is currently exposed in the inspected implementation.                                             | Current source tree and registry types.          |

### 3.2 Existing but not yet canonically established

- The wireframe's visual starfield, map nodes, side rails, terminal, and discovery mechanism panels are **design intent**, not authored lore.
- The names, identities, motivations, histories, and behaviors of any named entities are not established by the inspected current source.
- Specific locations, rooms, sectors, routes, anomalies, hidden fragments, or narrative events are not established as canon by the current source material.
- Any unlock threshold, discovery sequence, or completion percentage shown in a mockup is illustrative until confirmed.
- The current registry's `DiscoveryRecord` shape exists in TypeScript, but its existence does not mean the discovery system has been authored or implemented.

### 3.3 Important conflict to preserve

The phrase "lore and rewards" in Issue #115 must not override Constitution Part VIII:

- Discoveries are evidence, not rewards or achievements.
- Entities are not rewards, mascots, characters, or lore.
- Presence does not depend on rewards or progression.
- Discovery reveals existing truth; it does not create truth.

**Resolution:** interpret "lore" as the Observatory's authored explanatory language, environmental context, and verified history. Interpret "rewards" as optional _informational value_ revealed through exploration, not points, collectibles, status, or gated access. If the owner wants to revise these constitutional rules, that is a separate explicit product decision.

## 4. Proposed Explorer experience (not canon until approved)

### 4.1 Narrative tone

Use a restrained institutional / astronomical / archival voice:

- Curious, precise, observant.
- Suggestive rather than theatrical.
- No omniscient narrator, sentient Observatory, talking mascot, or invented character motivations.
- Avoid fantasy RPG tropes such as quests, loot, XP, levels, rarity tiers, and boss encounters.
- Use terms such as **signal**, **trace**, **record**, **connection**, **observation**, **index**, and **archive** only where their meaning is clear.

Example copy direction (proposed copy, not existing canon):

- "A connection is available to inspect."
- "Three recorded versions form this project's history."
- "This project shares two listed technologies with another record."
- "No supporting record has been added yet."

Avoid copy that implies the environment has feelings or is personally watching the visitor.

### 4.2 Environment and areas

**Proposal:** treat the Explorer environment as one continuous observatory space, with navigational areas representing useful ways of examining the portfolio rather than fictional places that need invented histories.

| Proposed area           | Purpose                                                            | Grounded content                                                                               |
| ----------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Observatory Index       | Overview of what exists and how records connect.                   | Project records, explicit predecessor/successor links, and supported references.               |
| Project Constellations  | Browse projects by kind, status, technology, or evolution.         | Existing project registry fields.                                                              |
| Evidence Archive        | Inspect engineering stories and supporting material.               | Authored project stories, repository files, tests, commits, and explicitly attributed sources. |
| Signals / Recent Traces | Show optional discoveries the visitor has already inspected.       | Visitor-local interaction history only; do not imply live telemetry.                           |
| Explorer Terminal       | Search and navigate records using a compact command/query surface. | Existing local project index and explicit supported relations.                                 |

These are proposed interface labels, not new Sector records. Do not create Sector nodes merely to match the table.

### 4.3 Entity direction

**Defer the entity system from the first release.** Do not introduce mascots or characters. If entities are reconsidered later, they should represent meaningful, evidence-backed things in the Observatory, for example:

- A project as an entity.
- A versioned project lineage as a connected group.
- A documented engineering pattern, once supported.
- A named system component only when a source establishes that component and its role.

Do not personify these entities or assign fictional emotions, intentions, dialogue, or agency. A project card, map node, or evidence panel may visually manifest an entity without creating a separate fictional character.

### 4.4 Discovery types

Start with three useful discovery classes. These are **presentation categories**, not necessarily new ontology node types.

1. **Connection discovered** — reveals an explicit relationship, such as AquaVeda's predecessor/successor chain or a project relationship already recorded in data.
2. **Evidence revealed** — exposes a source-backed implementation detail, constraint, tradeoff, observation, test, or engineering story that was previously collapsed behind a summary.
3. **Context revealed** — explains why a project or engineering choice matters, using authored and attributable material.

Do not create "secret facts" that are not present in the source. The hidden element should be the visitor's path to understanding, not the truth itself.

### 4.5 Meaningful exploration outcomes

Potential outcomes, ranked by value:

| Outcome                | Example                                                                        | Why it is useful                                                           |
| ---------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Connection explanation | Follow AquaVeda v0 → v1 → v2 and see what changed between versions.            | Helps visitors understand project evolution.                               |
| Engineering insight    | Open a HaloTask offline-sync investigation and inspect the mutation lifecycle. | Reveals technical depth that a summary cannot convey.                      |
| Evidence provenance    | Open a source reference for a documented decision or test.                     | Improves trust and inspectability.                                         |
| Related-work path      | Find projects that share explicitly recorded technologies.                     | Helps compare approaches without implying deeper architectural similarity. |
| Personal revisit trace | A local list of records the visitor chose to inspect.                          | Supports continuity without points or pressure.                            |

No outcome should grant exclusive access to resume, contact, project details, or essential navigation. Optional discovery may reveal deeper context, never basic portfolio access.

## 5. Discovery trigger and visitor-state rules

### 5.1 Trigger principles

A discovery should be triggered by an intentional, understandable action or by a transparent contextual cue. Avoid random unlocks and hidden time-based conditions.

Recommended first-release triggers:

- Open a project with an explicit predecessor/successor relationship: offer its version chain.
- Open a project with at least two shared listed technologies: offer the "shared technologies" connection, clearly labeled as a technology overlap only.
- Open a documented engineering investigation: mark that investigation as inspected and make its source references revisitable.
- Expand a contextual evidence note: record that the visitor has viewed that note.

Do not trigger discoveries based on dwell time, scroll depth, repeated visits, cursor movement, or arbitrary click counts. These signals are noisy and feel manipulative.

### 5.2 Persistence

Recommended first release:

- Store only a small set of visitor-local IDs for discoveries or notes explicitly opened.
- Use browser `localStorage` if continuity across visits is desired; no account or backend.
- Make reset/clear-history available.
- Do not collect identity, cross-site behavior, analytics, or remote telemetry as part of this feature.
- Do not expire or decay discoveries.
- If storage is unavailable, keep the feature functional for the current session and fail silently or show a small non-blocking explanation.

A visitor must be able to browse everything without enabling persistence.

### 5.3 Revisit and reset

- A discovery log should link directly to the record or evidence it references.
- Reopening a discovery must show the same source-backed content, not a different randomized reward.
- Reset should clear only the visitor's local exploration state, not project content or shared registry data.
- Provide "Clear exploration history" as an explicit action; do not bury it.
- No streaks, daily check-ins, penalties, or lost progress.

## 6. Lightweight data model and integration proposal

### 6.1 Reuse what already exists

Current Explorer already:

- Reads canonical project records using `getProjects()`.
- Builds a presentation model with `buildExplorerProjects()`.
- Filters by project type, status, technologies, and evolution.
- Builds evolution chains from explicit predecessor/successor data.
- Derives shared-technology relationships using an explicit threshold of two shared technologies.
- Keeps filter and selected-project state local; no data is sent anywhere.

This is a strong foundation. Do not replace it with a second content model.

### 6.2 Keep truth and visitor state separate

Use two conceptual layers:

**Authored discovery content** (static, typed, reviewed):

- `id`
- `title`
- `summary`
- `kind` (connection, evidence, context)
- `trigger` (explicit project/relationship/evidence reference)
- `target` (project ID or evidence route/anchor)
- `sourceRefs` (repository/story/document references)
- `status` (draft, approved; editorial workflow only)

**Visitor exploration state** (local preference/progress):

- `seenDiscoveryIds: string[]`
- optional `lastVisitedDiscoveryId`
- schema version for safe local migration

Do not store authored discovery text, project truth, or fabricated observations in local visitor state.

### 6.3 Relationship to the existing DiscoveryRecord schema

The current `DiscoveryRecord` includes `id`, `type`, `confidence`, `status`, optional `summary`, `reveals`, `supportedBy`, and `notes`.

That schema is not yet populated, and its semantics are stronger than a UI "unlocked card". Do not populate it merely to drive a gamification feature. First decide whether each proposed record is an actual evidence-backed Observatory Discovery under the Constitution. If it is only explanatory UI content, keep it in a separate presentation/content model and link it to canonical sources.

### 6.4 Integration points

- **Project source:** `src/data/registry/data.ts` and `src/data/registry/store.ts`.
- **Explorer derived model:** `src/features/explorer/explorer-model.ts`.
- **Explorer surface:** `src/features/explorer/explorer-experience.tsx`.
- **Project evolution:** existing `buildEvolutionChain()`.
- **Related projects:** existing `buildRelated()`; retain its exact "shared technologies" meaning.
- **Shell/window behavior:** integrate through existing app registry and shell state only after content and trigger rules are approved.
- **Persistence:** a small isolated local-storage helper/store; do not add a backend.

Do not let a discovery presentation component write to the project registry, alter project status, or materialize graph relationships.

## 7. Suggested staged implementation

### Stage 0 — Owner review (required before implementation)

Approve or revise:

- Narrative tone and terminology.
- Whether the proposed area labels are useful.
- The three discovery classes.
- The initial list of real discovery candidates and their sources.
- Whether visitor-local discovery history should persist across visits.

No feature implementation before this approval, per Issue #115.

### Stage 1 — Content and trigger manifest

- Create a small typed list of approved discovery entries.
- Each entry must cite a real project/source reference.
- Start with a handful of high-value entries, not a complete fictional world.
- Validate target IDs and source links.
- Add an honest empty state if there are no approved discoveries.

### Stage 2 — Local exploration state

- Track which approved entries a visitor has opened.
- Persist only IDs locally.
- Add revisit and clear-history actions.
- Keep the feature optional and non-blocking.

### Stage 3 — Explorer UI

- Add contextual signals to the Explorer environment.
- Surface the Observatory Index and evidence archive as navigational views.
- Add an optional discovery log.
- Use subtle visual feedback and the mode's existing atmosphere.
- Preserve all-project access, keyboard/touch support, reduced motion, and mobile layout.

### Stage 4 — Refinement

- Review whether each discovery improves understanding.
- Remove any mechanic that adds clicks without insight.
- Do not add progression levels, points, or social competition unless a separate user-approved product need emerges.

## 8. Proposed initial discovery candidates (require source confirmation)

These are candidates based on current registry facts and inspected source repositories, not yet approved Discovery records:

| Candidate               | Trigger                                                                    | What it reveals                                                                                                                                                                                                                                        | Current basis                                                                                                                                                                                                                                                                                                          | Caveat                                                                                                                                                                                                                                                   |
| ----------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AquaVeda evolution      | Open any AquaVeda version or select "Version history".                     | v0 → v1 → v2 progression and each recorded version's summary.                                                                                                                                                                                          | Explicit predecessor/successor IDs in project data.                                                                                                                                                                                                                                                                    | Do not imply every version is deployed or equally mature.                                                                                                                                                                                                |
| HaloTask evolution      | Open HaloTask Pro's history / evolution view.                              | The project grew from a vanilla HTML/CSS/JavaScript task manager with localStorage persistence into the current React + TypeScript + Vite / Node.js + Express + MongoDB application, including IndexedDB-backed offline mutations and synchronization. | `Mystify7777/Codeveda` (`Level2/ToDo/V1`, `Level2/ToDo/V2`, and repository README); `Mystify7777/Halotask-Pro/Halotask` legacy snapshot; current `Halotask-Pro/README.md` and existing HaloTask Pro engineering book. CodeVeda README states the repository work was built during an internship at Codveda Technology. | Treat the CodeVeda ToDo versions as the documented early project lineage, not as proof of the precise date or that every intermediate step is captured. Verify commit chronology and any missing transition stages before publishing the full narrative. |
| Offline continuity      | Open HaloTask Pro's engineering investigation.                             | How local mutation persistence and server reconciliation fit together.                                                                                                                                                                                 | Project source material / Stories repository needed.                                                                                                                                                                                                                                                                   | Verify exact implementation and cite the relevant story/code revision before publishing.                                                                                                                                                                 |
| Explainable trust       | Open CyberShield's project detail.                                         | The project's stated trust-analysis thesis and evidence-aggregation identity.                                                                                                                                                                          | Current project record.                                                                                                                                                                                                                                                                                                | Deeper scoring details require project source review.                                                                                                                                                                                                    |
| Observable architecture | Open DevLens.                                                              | Why capture, storage, and presentation are distinct concerns.                                                                                                                                                                                          | Project record and DevLens source material.                                                                                                                                                                                                                                                                            | Verify package boundaries against current source before publishing details.                                                                                                                                                                              |
| Shared technology       | Open a project with at least two technologies shared with another project. | The exact overlapping technology names.                                                                                                                                                                                                                | Existing `buildRelated()` model.                                                                                                                                                                                                                                                                                       | Label as shared technology, not shared architecture or collaboration.                                                                                                                                                                                    |

These candidates must not be added to `DiscoveryRecord[]` until their evidence basis and intended semantics are reviewed.

## 9. Acceptance criteria for the eventual feature

- Every discovery points to a real project, explicit relationship, or attributable source.
- Established canon, uncertain interpretation, and proposed content remain visibly distinguishable in source documentation.
- The Observatory never claims to be conscious or personally aware of a visitor.
- Entities are not turned into mascots, fictional characters, or collectible rewards.
- Discoveries reveal existing truths; they do not create new truth or change project facts.
- No points, leaderboards, streaks, countdowns, random rewards, or punitive progression.
- All important portfolio content remains reachable without exploring.
- Every discovery can be revisited and visitor-local history can be cleared.
- State is local, minimal, and optional; no account or backend.
- Keyboard, touch, focus, reduced-motion, and mobile behavior remain usable.
- If no approved discovery exists, Explorer remains complete and useful without a fake empty reward system.

## 10. Owner decisions required

1. **Terminology:** Keep constitutional language ("discoveries are evidence, not rewards") and use "exploration outcomes" for the useful information visitors uncover?
2. **Areas:** Are Observatory Index, Project Constellations, Evidence Archive, Signals/Recent Traces, and Explorer Terminal acceptable as interface areas, or should the experience remain less explicitly spatial?
3. **Entities:** No additional entities or character content are introduced under Issue #115. This does not supersede the existing Knight/Fairy direction in `docs/MYSTIFY_OBSERVATORY_CURRENT_BRIEF.md` and its implementation issues.
4. **Persistence:** Should opened discoveries persist across visits in localStorage, with a clear-history control?
5. **First content:** Approve AquaVeda evolution as the first discovery path, then add engineering-story paths only after their sources are checked?

**Decision record:** Items 1, 2, 3, and 4 are approved as recorded above. For item 3, the scope is specifically Issue #115: it does not cancel the separately approved Knight/Fairy work in the current product brief. Item 5 approves AquaVeda evolution as the first path and authorizes investigating HaloTask's evolution as a second candidate, not publishing an unverified discovery. Other proposed lore labels and discovery entries remain provisional.

## 11. References

### Observatory source material

- `Documentation/CONSTITUTION_PART_I_IDENTITY.md`
- `Documentation/CONSTITUTION_PART_VI_EPISTEMOLOGY.md`
- `Documentation/CONSTITUTION_PART_VII_TRAVERSAL.md`
- `Documentation/CONSTITUTION_PART_VIII_ENVIRONMENT.md`
- `Documentation/CONSTITUTION_PART_IX_INTERPRETATIONS_AND_SURFACES.md`
- `Observatory Core Docs/Observatory/observatory-doc1-ontology.md`
- `Observatory Core Docs/Observatory/observatory-doc2-registry.md`
- `Observatory Core Docs/Observatory/observatory-doc4-schema.md`
- `docs/MYSTIFY_OBSERVATORY_CURRENT_BRIEF.md`
- Locked Wireframe, pages 5–6.

### External research

- Liu, D., Santhanam, R., & Webster, J. (2016). _Towards Meaningful Engagement: A Framework for Design and Research of Gamified Information Systems_. [PDF](https://idsdl.csom.umn.edu/c/share/TowardsMeaningfulEngagementNov11.pdf)
- Nicholson, S. (2015). _A RECIPE for Meaningful Gamification_, in _Rethinking Gamification_. [PDF](https://meson.press/wp-content/uploads/2015/03/9783957960016-rethinking-gamification.pdf#page=300)
- Mora, A. et al. (2019). _A Guide for Game-Design-Based Gamification_. Informatics, 6(4), 49. [Article](https://www.mdpi.com/2227-9709/6/4/49)
- The Decision Lab. _Ethical Gamification: Ground Rules for Behavioral Design in Products_. [Article](https://thedecisionlab.com/insights/technology/design-is-becoming-behavioral-heres-how-to-ethically-implement-gamification)

---

**Status reminder:** This is a research and design proposal. It does not authorize implementation, add canon, create registry records, or approve any proposed lore. Obtain owner review first.
