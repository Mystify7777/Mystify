# Project Presentation Specification

**Status:** Working specification for implementation  
**Parent:** [#174 — Coordinate mode-aware project presentation](https://github.com/Mystify7777/Mystify/issues/174)  
**Task:** [#175 — Audit current project presentation and define the presentation specification](https://github.com/Mystify7777/Mystify/issues/175)  
**Repository baseline inspected:** `master` at `61d0451d276dfa9c16122d2b413f9b1cc36e3dcd` (16 December 2026)  
**Product authority:** `docs/MYSTIFY_OBSERVATORY_CURRENT_BRIEF.md` v1.6, plus the newer owner decisions captured in #174.

This document describes the intended presentation contract and the implementation gap found during repository inspection. It is not a claim that the proposed compositions or navigation already exist.

---

## 1. Product intent

One portfolio presents the same project truth through three visitor perspectives:

- **Recruiter:** quickly assess the work, the candidate's contribution, demonstrated capabilities, and supporting evidence.
- **Explorer:** understand what a project is, how it evolved, what it uses, and which other work it is explicitly connected to.
- **Engineer:** inspect how engineering problems were reasoned about and solved, with evidence, trade-offs, constraints, and limitations.

Mode may change the order, visual treatment, emphasis, and depth of information. It must not change project facts, deployment status, links, or evidence.

The project is the shared subject. The mode is the visitor's lens.

### Confirmed owner decisions

The following decisions were explicitly confirmed in the project-presentation discussion and recorded in #174:

1. Prefer the **same project-detail window** across all three modes, with shared behavior/state and mode-specific compositions. Separate mode-specific windows are an acceptable fallback if a shared window creates disproportionate complexity.
2. **Detail first.** Selecting a project opens its detail presentation. Launching the hosted application is a separate action from inside that presentation.
3. Detail actions may include launching/opening the project, visiting its repository, opening external destinations in a new tab, and moving into relevant Engineer material.
4. Prefer an embedded project window where the existing framing-header check permits it. Keep a new-tab fallback and distinguish verified deployment from a merely recorded URL.
5. Balance imagery and text. Image-led presentation is welcome, but loading cost matters. Modes may use different visual rendering.
6. Engineer navigation begins with engineering philosophies that span multiple projects. Each project should demonstrate the philosophy in its own specific way.
7. HaloTask Pro is the first implementation/content specimen because its engineering history is documented. This does not change the featured order: AquaVeda, HaloTask Pro, CyberShield, StockSphere.
8. AquaVeda v2 is the primary current experience. v0 and v1 remain distinct historical versions in the Explorer and Engineer archives.
9. Release the useful simplified experience first. Full wireframe depth is a later refinement, not a prerequisite.

### Authority and conflict resolution

The v1.6 brief's older interaction note says Explorer/Engineer project icons launch first and details are secondary. The newer explicit owner decision in #174 changes this to **detail first**. Implement the newer decision.

The locked wireframes remain visual/interaction references, not pixel-perfect contracts. The current brief and explicit owner decisions take precedence over older archived proposals.

---

## 2. Current implementation audit

Inspected the current project feature, registry types/data, Explorer inspector/model, Recruiter dashboard/quick access, shell project navigation, live-project window integration, Engine Room, and investigation registry.

### Existing foundation to reuse

| Area | Current implementation | Implication |
|---|---|---|
| Canonical project truth | `src/data/registry/types.ts`, `data.ts`, `store.ts` | Continue using the registry. Do not create mode-specific project copies. |
| Shared project detail | `src/features/projects/projects-app.tsx`, `project-view.tsx` | A shared detail window and renderer already exist. Extend them rather than replacing them. |
| Mode depth | `src/features/projects/depth.ts`, `view-model.ts` | Recruiter, Explorer, and Engineer already receive different depth over the same project record. |
| Project index | `project-index.tsx`, `index-model.ts` | Index lists and navigates by stable project ID; it does not own project detail content. |
| Explorer inspection | `src/features/explorer/project-inspector.tsx`, `explorer-model.ts` | Existing inspector provides summary, technologies, evolution, technology overlap, and an action to open the full project. |
| Recruiter entry | `src/features/recruiter/quick-access.tsx`, `recruiter-dashboard.tsx` | Recruiter already opens the shared Projects window from quick access. Keep its concise entry path. |
| Hosted project windows | `src/features/live/live-project-window.tsx`, `live-projects.ts`, `ObservatoryShell` | Separate live windows already handle framing checks and new-tab fallback. Integrate these as detail actions rather than creating a second embed system. |
| Shell navigation | `src/components/shell/observatory-shell.tsx` | The shell owns the selected project ID and opens the shared Projects window. Keep content out of shell components. |
| Engineer inspection | `src/features/engineer/engine-room/` | Reuse the Engine Room, its five-level inspection ladder, evidence labels, investigation walkthrough/model, and project navigation intents. |
| Project evolution | `src/features/projects/evolution.ts`, `evolution-chain.tsx` | Preserve the explicit AquaVeda v0 → v1 → v2 chain. |

### Current behavior and gaps

- `ProjectsApp` builds one project view from the canonical registry and current mode. The same project renderer is used for all three modes.
- `MODE_DEPTH` changes the visualization lens and the amount of decision, constraint, deployment, repository, observation, and evolution detail exposed.
- `ProjectView` currently follows one shared sequence: project identity/status, entry question, thesis, engineering identity, capability, summary, visualization, then expandable Architecture, Engineering decisions, Constraints, Evidence, and optional Evolution layers.
- This is a useful technical inspection structure, but not yet three distinct storytelling compositions. Recruiter currently gets a bounded version of the same technical layer sequence rather than a dedicated contribution/outcome-first story.
- The shared project detail has no prominent project hero/media model. `ProjectRecord` has no authored image/gallery fields. Its current visualization is a generated SVG relationship/lens diagram, not a product screenshot or project gallery. _Update: that figure is no longer a diagram. It is now a record arranged by kind of fact (where it runs, where it lives, what it is built with) with a version lineage rail, because the registry records attributes and one real relationship (version order), not parts of a system. See `features/projects/project-visualization.tsx`._
- Repository and deployment links are currently surfaced inside the expandable Evidence layer. They are not yet a clear, consistent set of top-level detail actions.
- Hosted project windows are separate from the project detail view. The shell can open them from desktop icons/commands; the detail view does not yet provide the complete owner-approved action set.
- The Explorer inspector already distinguishes technology overlap from a verified design relationship. Preserve that honest wording.
- The Engine Room currently has a project selector and project-specific inspection ladder. The investigation registry currently contains two authored investigations: HaloTask's queue/promise and AquaVeda's restoration/session race. Both investigations currently point to one project ID.
- The registry contains a single `Category Integrity` pattern marked `DERIVED`, strength 1, with no supporting observations in the current observations array. It is not a validated cross-project philosophy catalogue and must not be presented as one.
- Project facts and technical records already have evidence-basis fields. The UI distinguishes verified implementation, authored decision, observed result, intended architecture, and simulation/modelled content. Preserve this distinction.

### Architecture conclusion

The existing shared renderer is a good base. The likely change is a mode-aware **composition layer** over shared project data and shared window/navigation behavior, not a new project system.

Keep the shell responsible for window and navigation orchestration. Keep project facts in the registry. Keep authored investigations/stories separate from registry facts. Let each mode compose those inputs for its visitor goal.

---

## 3. Shared project-detail contract

### Entry and identity

- Selecting a project from any mode opens its detail presentation first.
- The selected project is identified by its stable registry ID.
- The same project ID and canonical project record are used in every mode.
- The detail window has a clear project identity, current status, and version label where applicable.
- Unknown project IDs show a recoverable not-found state. They must not silently substitute a different project.
- The visitor can return to the index or originating context without losing the selected project unexpectedly.

### Shared behavior

The shared detail experience owns:

- project identity and status presentation;
- access to the canonical project view model;
- shared navigation/actions;
- mode-aware composition selection;
- accessible heading/focus behavior and scroll container;
- fallbacks for missing media, deployment, or repository links.

It does **not** own:

- copies of project facts for each mode;
- live runtime telemetry that is not connected;
- a second project registry;
- a new embed implementation;
- speculative project relationships or engineering stories.

### Mode switching and context

- Switching modes while a project is open must preserve the selected project ID and keep the existing mode-restricted-window preservation behavior intact.
- The newly selected mode may render a different composition and depth for the same project.
- Do not reset project identity just because the mode changes.
- When moving from a project detail to an Engineer investigation, pass the relevant project/investigation intent. Provide a clear route back to that project.
- When returning from an investigation, restore the project context where practical.
- Existing mode-restricted windows remain mounted/hidden according to the shell contract; do not alter their preservation behavior as a side effect of project presentation work.

### Detail actions

Actions should be visible near the project identity/summary, not buried as incidental links in a collapsed technical layer.

| Action | Show when | Behavior |
|---|---|---|
| **Open project** | Deployment status is `VERIFIED_LIVE` and a safe URL exists | Open in the Observatory live-project window when the framing check permits. |
| **Open in new tab** | A verified live URL exists, or an explicit external destination is otherwise valid | Open with safe external-link attributes. Keep this available as the fallback for blocked/indeterminate embeds. |
| **Repository** | A public repository URL can be constructed from canonical repository data | Open the source repository in a new tab. Do not invent URLs for private/unknown repositories. |
| **Engineer investigation** | A relevant, authored investigation exists for this project | Navigate to the relevant investigation with project context. Do not show a dead generic Engineer button. |
| **Other links** | Canonical `ProjectLink` records exist and pass URL validation | Show labelled links with their actual type/purpose. |

Rules:

- `VERIFIED_LIVE` and `URL_RECORDED` are not interchangeable.
- A recorded-but-unverified URL must not be presented as a verified live project. The owner decision permits launch actions for verified live destinations; other recorded URLs require an explicitly labelled, deliberate external-link treatment if the product chooses to expose them.
- A frame loading successfully does not upgrade deployment verification.
- A framing refusal must show a clear blocked state and preserve the new-tab fallback.
- An indeterminate framing check may attempt the frame only if the existing live-window contract allows it; keep the fallback visible.
- Do not render dead/disabled-looking buttons when the destination is absent. Omit unavailable actions or explain why an expected action is unavailable.
- Do not mount/load the iframe merely because the detail view opened. Launch is an explicit visitor action.

### Shared content contract

The detail presentation should draw from these canonical sources:

- `ProjectRecord`: name, version, summary, thesis, entry question, capability, engineering identity, status, maturity, deployment status, deployment metadata, repository, technologies, and links.
- Project-owned constraint/trade-off/observation records from the registry, including their recorded evidence basis.
- Existing explicit version relationships.
- Authored investigation/story content, linked by stable IDs and project IDs, without copying registry facts into story records.

Absence is meaningful. If the registry or story source does not record a value, display an honest omission/empty state rather than filling it with generic copy.

---

## 4. Mode-specific compositions

The same shared project-detail window should select a distinct composition based on mode. The following are the recommended information architectures, not mandates for one giant conditional component.

### Recruiter — the case for this project

**Visitor question:** What is this project, what did the candidate personally contribute, and is there enough evidence to justify a closer look?

Recruiter presentation has two deliberate levels. The first is a compact scan; the second is optional depth. Do not make a recruiter read an engineering essay to discover the project basics.

#### Level 1 — the project snapshot

The first viewport should answer, in this order:

1. **Project title** and version where relevant.
2. **Short description:** one or two plain-language sentences explaining the problem, the solution, or both. Prefer concrete language over a generic mission statement.
3. **Tech stack:** the principal languages, frameworks, platforms, and important services. Keep it compact; do not dump every dependency.
4. **Current status:** clearly distinguish live/deployed, in development, completed but undeployed, archived, or planned.

These four facts should be visible together without opening accordions or scrolling through technical sections. A visitor should be able to understand what the project is and its maturity in a few seconds.

#### Level 2 — contribution and engineering impact

A clearly signposted expansion should reveal the candidate's actual work:

1. **My contribution:** what the candidate personally built, owned, enhanced, fixed, or improved. Separate individual contribution from team/project-wide work.
2. **Important changes:** concrete features, workflows, architecture, reliability, performance, or developer-experience improvements attributable to the candidate.
3. **Direction-setting decisions:** decisions that materially changed the project's direction, scope, architecture, or product behavior. Explain the context and why the direction changed.
4. **Evidence and outcome:** implementation links, merged PRs, shipped behavior, measurable results where genuinely available, and relevant artifacts.
5. **Further depth:** links to the relevant Explorer story or specific Engineer investigation.

Use concrete details: feature names, affected flows, technical boundaries, before/after behavior, and links to source evidence. Avoid vague claims such as “worked on backend” or “improved performance” without saying what changed. Do not invent ownership, impact metrics, or decision authority.

#### Recruiter presentation rules

- This is the fastest and most scannable composition.
- Keep Level 1 compact and visible by default; Level 2 is available on demand.
- Use short labels, concise copy, strong heading hierarchy, and compact stack/status metadata.
- Lead with the project and the candidate's contribution, not a technical layer accordion.
- Avoid duplicating Profile/resume content. Project contribution must be specific to this project.
- Do not force every project to have identical amounts of Level 2 content. Show only what is supported.
- The flagship sequence remains separate from the four-item Featured catalogue.
- Featured order remains AquaVeda, HaloTask Pro, CyberShield, StockSphere. HaloTask is the first implementation specimen, not the first featured item.

### Explorer — the project as an evolving system

**Visitor question:** What is this project, what is it made of, how did it change, and how does it relate to other work?

Recommended order:

1. **Visual identity:** project name, purpose, status, and a meaningful project screenshot/visual if one exists.
2. **Project overview:** entry question, thesis, summary, and engineering identity.
3. **What it contains:** major capabilities, technologies, architecture at an approachable level.
4. **Evolution:** version chain and meaningful changes, where explicitly recorded.
5. **Relationships:** explicit version links and carefully labelled technology overlap or authored engineering relationships.
6. **Project actions:** verified live experience, repository, external material.
7. **Deeper inspection:** links to relevant Engineer investigations.

Presentation rules:

- More visual and contextual than Recruiter, without becoming a simulated world or requiring the spatial Index.
- Use the practical catalogue as the reliable route to all projects. Catalogue search/filtering remains in #71.
- Keep AquaVeda v2 primary. v0/v1 remain distinct archive/history nodes.
- Distinguish a declared technology overlap from a meaningful engineering relationship. The current Explorer model already states that shared technology is overlap, not proof of similar design.
- The project detail must remain complete enough to understand without a screenshot or live embed.

### Engineer — the engineering question across projects

**Visitor question:** What recurring engineering problem or principle is being explored, and how does it manifest differently in real projects?

The entry point should be a **philosophy/investigation**, not a generic list of project case studies. A philosophy can connect multiple project-specific examples. Each example must explain the actual context, decision, implementation, evidence, and limitations for that project.

Recommended hierarchy:

1. **Philosophy catalogue:** a small set of defensible engineering themes, each with a clear question and short explanation.
2. **Investigation:** the concrete engineering question and why it matters.
3. **Project examples:** one or more projects that demonstrate the theme, each with its own distinct context.
4. **Reasoning:** constraints, alternatives, decisions, trade-offs, and what was gained or sacrificed.
5. **Implementation and evidence:** source links, relevant code/PR/ADR/story references, and verified behavior.
6. **Limitations and lessons:** what the design does not guarantee, what remains unverified, and when the decision should be revisited.
7. **Related projects/investigations:** navigate across the philosophy without losing context.

A project can participate in multiple philosophies, but each relationship must be explained. Do not infer relationships from technology overlap alone.

**Taxonomy status:** no final philosophy taxonomy is approved by this specification. The names below are research directions to validate in #179 against the Stories repository and source evidence:

- State, identity, and consistency.
- Trust, validation, and system boundaries.
- Observability and separation of concerns.
- Resilience, recovery, and graceful degradation.

The current `Category Integrity` pattern is not evidence for this taxonomy. Its source is marked derived but has no supporting observations in the current registry data. The current investigation type is also one-project-per-investigation. #179 must decide how to group project-specific examples under cross-project philosophies without forcing unrelated material into a shared theme.

### Information hierarchy and visual structure

The visual hierarchy must make the information architecture obvious. A visitor should be able to tell what is primary, what is supporting context, and what can be explored further without reading every paragraph.

- Give each project detail one clear primary heading: the project name.
- Place the mode's most important answer immediately below it. Recruiter: purpose and status; Explorer: project identity/story hook; Engineer: the engineering question.
- Use a small number of visually distinct section levels. Do not style every fact as a card or give every heading equal weight.
- Keep related facts together. Project status and stack are compact metadata, not standalone essay sections.
- Use diagrams and screenshots to explain or prove something; caption them with what the visitor should notice.
- Prefer a clear vertical reading path over decorative grids. Use columns only when they improve comparison or preserve a meaningful relationship.
- Keep actions visually distinct from descriptive content and place them near project identity/summary.
- Progressive disclosure should hide secondary depth, not essential context. Collapsed content must be clearly labelled so visitors know what is available.
- Maintain semantic heading order, readable contrast, keyboard access, and responsive reflow. Visual styling must reinforce the content structure rather than substitute for it.

### Mode composition implementation shape

Prefer small mode-specific composition components that consume the same shared project view model and action/navigation contract. Keep common identity/actions in shared components.

Avoid:

- one large `ProjectView` filled with deeply nested mode conditionals;
- three copies of project data;
- three independent project-detail windows unless the shared composition proves impractical;
- putting mode-specific copy into the shell or registry solely to simplify rendering.

A practical shape could be:

- shared `ProjectDetail` frame/header/actions;
- `RecruiterProjectComposition`;
- `ExplorerProjectComposition`;
- `EngineerProjectComposition` or an Engineer investigation hand-off.

This is a suggested component boundary, not a requirement to introduce an abstraction before the code needs it.

---

## 5. Engineer philosophy and evidence model

### Keep facts and authored explanations separate

- Project facts and deployment status remain in the project registry.
- Engineering constraints and trade-offs remain records with explicit evidence-basis metadata.
- Investigations remain authored walkthroughs with pinned source revisions, story references, claim-basis labels, modeled frames, verification notes, and limitations.
- Philosophy grouping should reference these records rather than copy their claims into another source of truth.

### Evidence labels

Continue using the project's existing distinctions. At minimum, readers must be able to tell:

- **Verified in source / Verified implementation:** supported by the cited implementation at the stated revision.
- **Authored explanation / Authored decision:** the owner's explanation or recorded decision, not an independently observed runtime fact.
- **Observed result:** an actual recorded observation/result with a traceable basis.
- **Modeled:** a conceptual walkthrough or state model, not an executing simulation or live telemetry.
- **Intended architecture:** planned or proposed behavior, not implemented behavior.
- **Basis not recorded:** no evidence basis is recorded; do not infer one from persuasive prose.

The existing investigation model explicitly says its walkthrough/model is not runtime telemetry. Preserve that limitation.

### Initial research inputs

The Stories repository already contains material across HaloTask Pro, CyberShield, DevLens, AquaVeda v2, and ShopStock. Initial story titles and reviewed content show possible cross-project connections, for example:

- HaloTask's offline queue, account-bound replay, transactional local persistence, and acknowledgement races.
- AquaVeda's account-restoration/session race and durable governance audit outbox.
- CyberShield's passive-only TrustScan boundary, service/deployment seam, report lifecycle, and authentication/account boundaries.
- DevLens' EventBus versus EventStore separation and plugins observing without owning host behavior.

These are candidate connections, not an approved final taxonomy. #179 should read the underlying stories and cited implementation, then choose only themes that explain a real shared engineering question.

### Data modeling direction

Use simple typed local data and stable IDs. A many-to-many relationship is appropriate at the presentation level: one philosophy can reference multiple project-specific investigations, and one project can appear under multiple philosophies.

Do not introduce a graph database, backend, generic ontology, or broad pattern-derivation engine. The first version can be authored, static data that references existing project and investigation IDs.

---

## 6. Media, loading, and visual guidance

### Media roles

Use media only when it helps the visitor understand the project:

- **Project identity/hero:** a real product screenshot or authored visual that identifies the application.
- **Feature evidence:** screenshots that show a capability described in the text.
- **Evolution:** before/after or version-specific imagery only where the assets genuinely correspond to those versions.
- **Engineering explanation:** lightweight SVG/HTML/CSS diagrams for architecture, state transitions, timelines, and cause/effect.

Do not use decorative stock images as a substitute for product evidence. Do not imply a screenshot is current if it depicts an older version.

### Loading rules

- Catalogue cards use small thumbnails, not full-resolution galleries.
- Load detail media when a project detail opens; load below-the-fold media lazily.
- Do not load every project's gallery in the index.
- Do not mount a live iframe until the visitor explicitly launches it.
- Use responsive image sources/sizes and preserve intrinsic dimensions/aspect ratios to prevent layout shifts.
- Provide a useful fallback for absent or failed images.
- Prefer SVG/CSS/HTML for simple diagrams instead of shipping large raster assets.
- Avoid loading all mode-specific media if the visitor can only see one mode's composition at a time.
- Keep the first viewport useful without waiting for optional imagery.

### Responsive composition

- **Desktop:** use available width for balanced image/text layouts and richer multi-column sections where they improve scanning.
- **Tablet:** reflow to fewer columns; keep detail actions visible and avoid tiny side-by-side text.
- **Mobile:** use a single readable column, compact but explicit actions, and no hover/right-click dependency. Images should fit the viewport without forcing horizontal scrolling.
- Preserve meaningful heading order, keyboard focus, touch target size, and reduced-motion preferences.
- Do not force the desktop window/OS metaphor onto small screens when the existing mobile navigation deliberately simplifies it.

Do not claim performance improvement without measuring an actual change. This issue defines sensible loading behavior; #180 and the integrated #94 review verify it.

---

## 7. Implementation sequence and issue boundaries

1. **#175 — this specification:** document the current system, owner decisions, mode contracts, and known gaps. No implementation refactor.
2. **#176 — shared detail/actions:** implement detail-first behavior, shared actions, verified launch/embed integration, repository links, and project-context navigation.
3. **#177 — Recruiter composition:** deliver the concise contribution/evidence-first project story.
4. **#178 — Explorer composition:** deliver visual/contextual detail and evolution-aware navigation; coordinate catalogue work with #71.
5. **#179 — Engineer philosophy model:** audit Stories and source evidence, approve a small taxonomy, and connect project-specific investigations without rebuilding the Engine Room.
6. **#180 — media/responsive refinement:** optimize media loading and verify project presentation behavior across viewports; coordinate with #94.

### Existing issue coordination

- **#58:** shell-to-Projects navigation and mode integration. This specification does not replace its acceptance work.
- **#71:** practical Explorer catalogue/filtering. Do not duplicate it in #178.
- **#72:** Engine Room foundation and first evidence-backed inspection, completed. Reuse it.
- **#74:** factual/evidence/deployment reconciliation. This specification does not certify project claims.
- **#94:** integrated desktop/tablet/mobile/accessibility review. Project-specific checks feed into it.
- **#144:** overall release sequencing and owner decisions.
- **#174:** presentation workstream coordination parent.

### Acceptance criteria for the presentation system

- A visitor can open a project from every mode and reach a useful detail-first presentation.
- The shared detail behavior uses one stable project identity and canonical project facts.
- Recruiter, Explorer, and Engineer have distinct compositions that answer their respective visitor questions.
- Project launch/repository/Engineer actions are visible, truthful, and available only when supported.
- Mode switching preserves selected project context and respects existing window lifecycle behavior.
- AquaVeda's version chain remains distinct and navigable, with v2 primary.
- Engineer philosophy groupings are based on reviewed stories/source evidence, not illustrative wireframe copy or technology overlap alone.
- Media is useful, responsive, lazy where appropriate, and never required for basic comprehension.
- Desktop, tablet, and mobile support all essential actions without hover/right-click dependency.
- Focused tests cover navigation/action visibility/context preservation and the important mode-specific composition boundaries. Existing tests should be extended rather than replaced with broad new infrastructure.

---

## 8. Open questions to resolve during implementation

These are intentionally not guessed in this specification:

1. Which actual project screenshots/media assets are suitable and current for each featured project? Inventory before choosing hero imagery.
2. Should Recruiter contribution content be authored as additional project presentation metadata, or should an existing verified contribution source be linked? Do not duplicate facts unnecessarily.
3. Which exact investigations should appear under each Engineer philosophy after the Stories audit?
4. Should an Engineer hand-off open the relevant investigation directly or open the philosophy with the relevant project preselected? Prefer direct relevance, but validate against the existing navigation contract.
5. How should an unverified but recorded external URL be exposed, if at all, beyond its explicit `URL_RECORDED` label? It must never be called verified/live.

These questions do not block the specification or the shared detail architecture. Resolve them only when the relevant implementation issue reaches that decision.
