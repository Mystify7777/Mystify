# Mystify Observatory — Current Product & Implementation Brief

**Version:** 1.4  
**Updated:** 12 December 2026  
**Repository:** https://github.com/Mystify7777/Mystify  
**Repository snapshot:** `4653db4a3d92138550639ec613a6241c0b82a7f2`  
**Status:** Current working brief for implementation agents

> This is the current working brief for product direction and implementation. It is not a constitution, a complete architecture specification, or proof that every described feature exists. Repository reality records what was present at the snapshot commit; product direction records the user's current decisions. Where they differ, preserve the product decision and record the implementation gap.

## 1. Product definition

Mystify Observatory is a portfolio website presented as an interactive observatory environment. It should make Aryan Kumar's engineering work easy to evaluate, explore, and inspect.

It is **a portfolio first**, not an ontology engine that happens to have a website attached to it.

**Core thesis:** Truth exists before presentation.

**Category Integrity:** Different kinds of truth must remain separate so each can stay honest in its own domain.

Visual quality, clarity, responsiveness, and useful interaction take priority over architectural ceremony.

### Visitor perspectives

One portfolio, three perspectives over shared project content:

1. **Recruiter** — fast, evidence-backed evaluation of identity, experience, strongest work, outcomes, resume, and contact.
2. **Explorer** — discovery through projects, categories, technologies, evolution, and related work.
3. **Engineer** — deeper inspection of architecture, constraints, tradeoffs, implementation challenges, cause/effect, and engineering lessons.

Modes may change presentation, emphasis, depth, and atmosphere. They must not change underlying project facts or create separate copies of project content.

## 2. Product decisions confirmed by the user

Treat these as the current product direction. Do not silently replace them with older specifications or implementation convenience.

### First visit and mode selection

- Recruiter is preselected and visibly recommended as the simplest starting path.
- When the gateway appears, a six-second countdown automatically enters Recruiter if the visitor does not interact.
- Any pointer/touch interaction or keypress cancels the countdown, allowing the visitor to inspect the choices and select Recruiter, Explorer, or Engineer explicitly.
- The gateway explains that visitors can switch perspectives at any time from the status bar.
- On consecutive visits, restore the visitor's last selected mode.
- A shared mode-switch control remains available after entering a mode.

**Implementation note:** mode state is held in Zustand and persisted through browser `localStorage`. The gateway defaults to Recruiter; the countdown is a deliberate low-friction path, not a claim that visitors must choose or understand the mode system before seeing the portfolio.

### Mode presentation

- The three modes should feel like one Observatory but have distinct atmospheres.
- Shared controls and underlying application behavior remain consistent.
- Recruiter is the clearest and quickest path and the automatic gateway default after six seconds of inactivity.
- Explorer and Engineer can use more exploratory/technical presentation without becoming separate applications.
- Mode-restricted windows remain mounted but hidden when switching perspectives, preserving their local React state and geometry when they become available again.

### Mobile

- Start with straightforward mobile navigation. Do not force the desktop OS metaphor onto small screens.
- A richer Android-like interaction model can be considered later if useful.
- Desktop-only actions such as right-click must have touch equivalents; no essential interaction may depend on hover or right-click.

### Featured project order

The user's current order is:

1. AquaVeda
2. HaloTask Pro
3. CyberShield
4. StockSphere

This is presentation order, not a claim that all four are deployed or equally mature. Preserve AquaVeda's version history rather than flattening v0, v1, and v2 into one ambiguous implementation. The exact version shown as the primary AquaVeda experience and each project's public status/link still need confirmation.

**Known repository mismatch:** current registry maturity flags and old project ordering do not yet encode this latest user decision. Reconcile the data before using it as the final featured sequence. Do not infer that old registry flags override this brief.

### Project detail and app launch

- Each project has a dedicated, full detail presentation.
- Where a suitable live deployment exists and permits framing, an embedded app/iframe may be offered in addition to the detail page.
- In Explorer and Engineer, project icons may use desktop-like interactions: primary click/tap launches the project experience; a secondary action opens project details.
- Launching inside Observatory versus opening a separate page remains an implementation choice.
- Never promise an embed before verifying the deployment exists and permits framing. Project detail must remain useful when embedding is unavailable.
- On touch devices, replace right-click with an accessible context action, long-press, or explicit details control.

### Profile and contributions

- Open-source contributions are a distinct Profile section.
- Include Hacktoberfest and other community contributions here.
- A broader personal timeline can be decided later; it is not a blocker for the first build.

### Deployment status and project claims

- Prepare a repository/deployment inventory and ask the user to confirm public status and destination for each project.
- Distinguish: live/deployed, in development, completed but undeployed, archived, and planned.
- Registry fields and README statements are evidence to review, not automatic proof of current deployment availability.
- Never invent deployment links, metrics, user impact, ownership, contributions, or implementation maturity.

### Wireframes and interaction scope

- The locked wireframes are strong visual and interaction references, not pixel-perfect implementation contracts.
- Preserve interactions that materially improve the experience.
- If an interaction is too complex or blocks a useful release, simplify or defer it rather than stalling the product.
- Keep the Observatory identity and desktop-inspired language, but adapt the experience to the device.

### Motion and theme

- Dark Observatory theme first.
- Minimal, purposeful motion that makes the environment feel alive.
- Transitions should feel polished and premium, not distracting or ornamental.
- Respect reduced-motion preferences and performance.
- Use semantic CSS variables/design tokens so another theme can be added later without rewriting components. Only one theme is required now.

### Technical scope

- Keep the current stack unless repository inspection shows a concrete reason to change it.
- Do not introduce a backend merely because the product is called an Observatory.
- Static, typed content is sufficient for initial portfolio content.
- Persist last-selected mode in the browser; introduce server persistence only if a real requirement appears.
- Start Explorer with category/technology browsing, project cards, evolution, and related projects. Add a relationship map progressively if it improves discovery.
- Engineer Mode must not become a generic blog list. Build it as interactive, evidence-backed investigations using diagrams, timelines, cause/effect, architecture exploration, and case studies.
- Keep intended architecture separate from verified implementation/runtime behavior.

## 3. Repository reality check

### Repository snapshot and housekeeping

This brief reflects `master` at **`4653db4a3d92138550639ec613a6241c0b82a7f2`**, the squash merge commit for PR **#122** on 12 December 2026. The implementation notes below describe this snapshot; older smoke-test records are explicitly historical.

- PR #59's repository cleanup remains in effect: historical documents are under `docs/archive/`; no historical source files were deleted.
- Prettier remains available through `npm run format`, but is not a push/PR quality gate.
- PR #70 added the Credentials app and an Engine Room foundation/inspection experience, wired Credentials into `ObservatoryShell`, and added tests for these features.
- PRs #117–#122 subsequently refined Engineer boot, gateway layout/navigation, Recruiter panel presentation, window persistence across perspective switches, and the first-visit fullscreen/gateway experience.
- PR #121 preserves mode-restricted windows while hidden during perspective switches, so their local state and geometry survive and they resume when available again. The associated issue #119 was completed.
- PR #122 adds an optional first-visit fullscreen offer where supported, the six-second Recruiter auto-entry countdown, and the longer identity animation. Quality passed on the merged PR.
- Explorer and Engineer are no longer placeholders. Both have working surfaces, with remaining work tracked by #71 and #72.

### Stack and quality workflow

- Next.js 15, React 19, TypeScript, Tailwind CSS 3, Zustand 5, Framer Motion 12, Vitest 3.
- Node.js >=20.9.

Scripts: `dev`, `build`, `start`, `lint`, `type-check`, `test`, `format`, and `format:check`. Formatting is a manual pass via `npm run format`.

CI runs `npm ci`, tests, type-check, lint, and build. Keep checks proportionate to a portfolio: protect real behavior and build correctness without adding enterprise-grade process or broad test infrastructure for its own sake.

### Existing application structure

- `src/app/` — Next app entry, global CSS, and contact API route.
- `src/components/shell/` — shell, status bar, dock, notifications, command palette, window manager, app registration/contract.
- `src/components/modes/` — mode gateway and selector.
- `src/features/recruiter/` — Recruiter content, boot sequence, evidence card, flagship sequence, cross-project signal, contact card.
- `src/features/projects/` — shared project index, project view, view models, depth rules, visualization, AquaVeda evolution presentation.
- `src/features/profile/` — Profile view model, content, sections, and app component.
- `src/features/observatory-boot/` — global boot sequence.
- `src/data/registry/` — project and evidence registry data/types/store.
- `src/data/profile/` — authored profile content.
- `src/state/` — Zustand Observatory state.
- `src/lib/` — shared mode and utility logic.

Do not replace this structure wholesale. Reuse the working shell and feature boundaries, then simplify only where implementation demonstrates a real need.

### What is implemented at the current repository snapshot

**Application and shell**

- Home route renders `ObservatoryShell`.
- Global Observatory boot sequence precedes the main experience.
- Status bar, window manager, dock, notifications, command palette, and registered app contracts exist.
- Dark visual foundation and responsive Tailwind layout exist.
- CSS custom properties and Tailwind color tokens exist, although some values are duplicated rather than derived from one token source.

**Mode gateway and shared shell**

- Selector presents Recruiter, Explorer, and Engineer; Recruiter is visibly recommended.
- Keyboard navigation and responsive mode selection exist.
- Mode state is held in Zustand and persisted through browser `localStorage`.
- The Observatory shell includes the window manager, dock, command palette, notifications, app registration, and shared app lifecycle.
- A global Observatory intro precedes the first-visit gateway. The intro is approximately 6.5 seconds in full-motion mode and approximately 0.72 seconds with reduced motion; the visible Skip Intro control is available immediately and uses the same completion path as natural completion.
- On a first visit, browsers that support the Fullscreen API and are not already fullscreen show an optional prompt before the intro. Visitors can enter fullscreen, continue in normal view, or press Escape to decline. Unsupported browsers skip the prompt. It is not shown again after the intro has been seen; intro replay from the command palette also skips the prompt.
- The gateway countdown lasts six seconds. It enters Recruiter only if the visitor has not clicked/tapped or pressed a key. Choosing another perspective or interacting with the gateway cancels automatic entry.
- The shared status bar provides perspective switching. Mode-restricted windows remain mounted but hidden across switches, preserving their state and geometry.

**Recruiter**

- Recruiter workspace contains evidence card, flagship sequence, cross-project signal, and contact card.
- Project selection from Recruiter can open the shared Projects window.
- PR #39's review summary is historical evidence about that PR's scope, not a complete assessment of the current Recruiter workspace.

**Projects, Explorer, and Engineer**

- Shared Projects app exists with registry-backed index and shared project detail renderer.
- Project view models apply mode depth rules; navigation uses stable IDs, back-to-index behavior, and missing-project handling.
- Project visualization and the AquaVeda v0 → v1 → v2 evolution chain exist.
- Explorer now supports the project discovery surface, including the catalogue, search/filtering, and project inspection. Remaining practical discovery work is tracked by #71.
- Engineer now includes the Engine Room inspection foundation and evidence/limit views. Integration and the first complete evidence-backed inspection remain tracked by #72.
- Shell-to-Projects integration/navigation is tracked by #58; shell discoverability, viewport, responsive, and accessibility polish is tracked by #56.
- Recheck original #7/#8 acceptance criteria before closing them; do not close them solely because a UI exists.

**Profile**

- Profile app component, view model, typed authored content, and sections exist.
- Current profile content includes education, Category Integrity as a candidate identity, separations, project lessons, scope steps, candidate pattern, and selected achievements.
- Content source comments refer to Master Context v2. Do not assume every desired Profile section, especially open-source contributions and a full timeline, is already presented.
- Verify app reachability and end-to-end integration before calling Profile complete.

**Profile, Credentials, and other apps**

- Profile app component, view model, typed authored content, and sections exist; verify reachability and completeness before calling Profile finished.
- Credentials app was added in PR #70 and is wired into the shell. The Smart India Hackathon 2024 finalist record currently has no verification reference and is marked unverified; see #75.
- Contact API route and tests exist. Without a valid `CONTACT_WEBHOOK_URL`, it intentionally returns HTTP 503 with `not_configured`; production delivery has not been verified. See #73.
- Resume PDF is present at `public/resume.pdf`.
- Check Lab and remaining Profile work against the current backlog before implementation; an issue's existence is not evidence of completion.

### Current registry snapshot

At `f5b79ed`, `src/data/registry/data.ts` contains:

- **12 Project records**, including three distinct AquaVeda records (v0, v1, v2).
- **0 Constraint records**.
- **0 Tradeoff records**.
- **0 Observation records**.
- **1 Pattern record**: Category Integrity (`pat-01`), marked `DERIVED`.
- **0 Discovery records**.

The Pattern has no supporting Observation records in the current arrays. Do not present it as a validated derived pattern. Profile code presents Category Integrity as a candidate. Empty collections are repository facts, not a mandate to invent records. Evidence reconstruction is tracked by #74.

Project IDs: `cybershield`, `halotask`, `stocksphere`, `aquaveda-v0`, `aquaveda-v1`, `aquaveda-v2`, `devlens`, `mystify`, `shopstock`, `sweety`, `good-finds`, and `word-wizards`.

These are repository counts, not a claim that the portfolio should display raw registry totals. Do not recreate unsupported August 2026 population counts from older context documents.

### Current backlog and smoke-test follow-ups

The 10 December 2026 local smoke test passed the main Recruiter, Explorer, and Engineer journeys, the shared shell, and a 390×844 mobile viewport. It also confirmed the resume endpoint returned HTTP 200. This was a local test, not deployed-production verification.

New focused follow-ups:

- **#73 — Contact delivery:** configure `CONTACT_WEBHOOK_URL` and verify real end-to-end delivery. The route currently returns `not_configured` when no valid webhook is configured.
- **#74 — Evidence/content integrity:** reconcile project technology/deployment completeness, reconstruct only defensible engineering evidence, and verify or revise the Recruiter “Across six projects” statement.
- **#75 — SIH finalist verification:** find an authoritative source or retain the explicitly unverified status.
- **#76 — First-visit boot experience:** completed and closed after PR #122. Skip Intro is immediately available, the full-motion intro is approximately 6.5 seconds (shorter than the original 10–11-second sequence), and reduced-motion behavior remains abbreviated.
- **#77 — Node test compatibility:** investigate why Node 26.8.1 needed `NODE_OPTIONS=--no-experimental-webstorage`; CI currently uses Node 20 and `package.json` allows Node >=20.9.
- **#78 — ESLint warning:** remove the anonymous default-export warning in `eslint.config.mjs` without changing lint rules.

Related existing issues:

- **#56 — Index reachability and responsive shell polish:** viewport positioning, discoverability, mobile visualization labels, accessible descriptions, and the reported hydration error #418.
- **#58 — Complete mode integration and project navigation:** shared Projects access and navigation contract across all three modes.
- **#71 — Explorer practical discovery experience.**
- **#72 — Engine Room integration and first evidence-backed Engineer inspection.**
- **#18 — Final visual, interaction, mobile, and accessibility polish.**
- **#19 — Production deployment/readiness:** deployed smoke test, contact verification, external links, metadata/Open Graph, and release runbook.
- **#6/#7/#8:** recheck original acceptance criteria against current implementation before closing.

Coordinate focused issues with their umbrella issue. Do not duplicate work from the older blueprint.

### Historical local smoke-test snapshot — 10 December 2026

The following results came from a local development/production-build smoke test, not a deployed production environment:

- Recruiter, Explorer, Engineer, shared shell, project index, Credentials window, command palette, and perspective switching passed the tested desktop flows.
- Explorer exposed all 12 projects; search/filtering, project inspection, related links, and full project opening passed.
- Engineer lifecycle, failure-path, evidence, and limitations views passed the tested flows.
- A 390×844 mobile viewport showed no horizontal overflow. This is one viewport, not a full responsive or accessibility audit.
- `/resume.pdf` returned HTTP 200 (47,010 bytes).
- Production build and type-check passed.
- Tests: under Node 26.8.1, the default `npm test` run reported 51 failures and 593 passes. With `NODE_OPTIONS=--no-experimental-webstorage`, all 45 test files and 644 tests passed. Do not treat the first result as 51 independent product bugs; investigate the runtime interaction in #77.
- Lint reported one warning for the anonymous default export in `eslint.config.mjs` (#78).
- Contact submission returned HTTP 503 with `not_configured` because `CONTACT_WEBHOOK_URL` was not configured. No delivery was tested (#73).
- At that historical snapshot, the global boot sequence totaled approximately 11 seconds and the skip control was not available on first visit. This was subsequently changed: the current implementation has an immediate Skip Intro control and a 6.5-second full-motion sequence (#76, completed).
- The SIH 2024 finalist credential has no verification reference and remains unverified (#75).
- The content audit found 0 Constraints, 0 Tradeoffs, and 0 Observations; 8/12 projects without deployment information; 4 projects without technology information; and an unclear basis for the Recruiter “Across six projects” wording (#74).

Not covered: deployed production behavior, actual contact delivery, external-link availability, multiple browsers, additional mobile sizes, full WCAG review, or a formal performance audit. Treat these as release/polish work under #18 and #19 rather than claiming they passed.

### Background asset preparation — 11 December 2026

Five generated Recruiter-mode background candidates have been prepared and optimized as 16:9 WebP files (maximum 1440×810, quality 78):

- `recruiter-observatory-01.webp` — restrained, dark observatory arch with a quiet central composition; recommended first candidate for implementation.
- `recruiter-observatory-02.webp` — panoramic observatory terrace and distant celestial vista.
- `recruiter-observatory-03.webp` — branded concept variant with prominent decorative elements; review carefully before production use.
- `recruiter-observatory-04.webp` — central celestial instrument and domed observatory composition.
- `recruiter-observatory-05.webp` — panoramic galaxy-facing observatory with strong central sky detail.

**Asset status:** generated and packaged for review, but not yet committed to the repository. The prepared pack is named `observatory-background-assets.zip`. Intended repository destination: `public/images/backgrounds/`.

These are five alternatives for the **same Recruiter/amber environment**, not five separate interface backgrounds. Do not ship all five as runtime backgrounds by default; select the best candidate during visual integration and keep the rest as design alternatives if useful.

Still outstanding:

- Explorer — violet/indigo celestial cartography or navigation chamber.
- Engineer — cyan/teal technical systems observatory.
- Mode gateway — neutral shared environment that does not bias the three perspectives.

The existing CSS gradients remain the fallback and should not be removed. No background should contain baked-in UI, readable text, logos, or decorative branding that competes with the actual interface. Keep image contrast subdued beneath content overlays.

## 4. Project content and source-of-truth rules

- Keep project content separate from presentation.
- Use one canonical project record/content source across modes.
- Prefer simple typed local data for the first release.
- Direct project IDs are sufficient for related-project navigation and version links.
- Do not build a graph engine, registry validator, or formal knowledge system as a prerequisite for useful project content.
- Constraints, tradeoffs, observations, patterns, discoveries, and evolution remain useful explanatory concepts. Initially they may be clear project detail sections or structured content fields.
- Add formal registries or relationship infrastructure only when the implemented experience demonstrates a real benefit.
- Do not fabricate symmetry. A project does not need an artificial constraint, tradeoff, observation, or discovery merely to fill a section.
- Label content status: verified implementation, authored decision, observed result, intended architecture, or simulation.
- Engineer Mode must not show modeled or simulated states as live runtime observations.
- Use the `stories` repository as source material for engineering case studies, while checking claims against cited source revisions/code where practical. Stories are not automatically proof of current deployment or current implementation.

### Source precedence for agents

1. Explicit user decisions in this brief and later user confirmations.
2. Current repository implementation for what actually exists.
3. Project-specific source material (including Stories) for engineering history, with revision/evidence caveats.
4. Locked wireframes for visual/interaction intent, subject to this brief.
5. Older specifications, constitutions, master contexts, and issue descriptions as historical or domain references.

If an older document conflicts with this brief, do not silently follow the older document. Surface the conflict and continue with the current brief unless the user decision is ambiguous or a factual/public claim needs confirmation.

## 5. Observatory Index and ambient entities

This section records the current direction for the spatial Observatory Index and its inhabitants, the Knight and Fairy. It is an experience layer within Explorer, not a replacement for the practical project catalogue and not a mandate to build a general-purpose ontology or graph platform.

### Product intent

The Observatory Index is a spatial environment through which visitors can encounter projects, engineering stories, and relationships gradually. It gives Explorer a sense of place and makes room for ambient entities whose behavior responds to genuine visitor activity.

The Index and the entities are separate responsibilities:

- The **Index** owns the world model: sectors, nodes, connections, content references, and discovery/visibility state.
- The **Entity System** owns shared entity lifecycle and coordination: trigger evaluation, appearance/departure, cooldowns, session limits, and shared environmental reactions.
- **Knight** and **Fairy** own their distinct identity, presentation, triggers, and intervention behavior. They consume the Index and shared Entity System; they do not create or own either.
- The existing practical Explorer catalogue and shared Projects experience remain available and distinct. Do not duplicate project records or make optional exploration a prerequisite for reaching portfolio content.

### Observatory Index

The Index should represent the Observatory as a set of meaningful sectors containing nodes connected by grounded relationships.

Expected concepts:

- **Sectors:** recognizable areas of the Observatory, suitable for grouping related content and providing entity affinity/origin locations.
- **Nodes:** inspectable locations representing actual projects, engineering stories, Observatory features, or other confirmed content.
- **Connections:** meaningful relationships between nodes, based on existing project/version data or confirmed engineering evidence.
- **Discovery state:** whether a node is known/catalogued in the current experience, kept separate from static world content.
- **Visitor signals:** reliable dwell, revisit, inspection, and cataloguing events that can be consumed by the Entity System.

Use stable IDs and existing project/story references wherever possible. Keep static world content separate from mutable discovery/session state. Start with the smallest typed model that supports the experience; do not introduce a generic graph engine, elaborate physics, backend accounts, analytics, or a second project registry.

The spatial presentation should feel atmospheric while remaining understandable and usable. Desktop can use a spatial composition; touch/mobile needs an intentional adaptation rather than a shrunken desktop map. Important content must remain reachable through ordinary navigation. Discovery is optional.

### Shared Entity System

The shared runtime coordinates Knight and Fairy without flattening their different personalities or behaviors.

Responsibilities include:

- Entity identity kept separate from observations, behavior, location, movement, affinity, and appearance history.
- Trigger evaluation and explicit handling of overlapping triggers.
- Appearance/departure lifecycle, cooldowns, session caps, and intervention limits.
- Shared status-bar messages and environmental reaction hooks.
- Mode restrictions and cleanup when an entity departs, a mode changes, or its owning experience unmounts.

The minimal identity concept is:

`Entity { id: string; name: string; type: "KNIGHT" | "FAIRY" | string }`

Do not force every responsibility into this identity record. Observations can record appearances, movement, and other events; sector affinity can be represented as a relationship; session state should remain separate from canonical identity.

### Knight

**Meaning:** discipline, engineering integrity, and system protection.

**Presentation:**
- Dark angular silhouette, sharp geometry, no glow; it absorbs ambient light.
- Appears already still and may slowly turn toward the cursor over approximately 1.5 seconds.
- Normally visible for approximately 1.2–1.8 seconds, then disappears instantly.
- Preferred locations: passive Terminal area, Engine Room node, and system-critical desktop areas. The top-right corner is reserved for the Easter egg.
- Never appears over windows, dock, status bar, or screen center.

**Organic triggers:**
- Chaos overload: 3 or more chaos controls toggled within 4 seconds.
- Repeated failed commands: the same invalid terminal command entered 4 or more times.
- Observatory Core forced: clicked before the Core is accessible.
- System stress: measured FPS below 44 for 8 or more consecutive seconds while chaos controls are active.
- A system-stress appearance does not trigger cursor intervention. Do not fabricate FPS; if a trustworthy measurement is unavailable, this trigger stays inactive.

**Cursor intervention:**
- Suppress clicks, hover events, and interactive triggers for 2.0–3.2 seconds while the cursor remains visually movable.
- Knight remains visible and watches.
- Knight disappears instantly; suppression continues for another 400ms before interaction returns.
- Status message: `the system has boundaries.`

**Mode behavior:**
- Explorer: full documented trigger system.
- Engineer: documented organic Knight triggers, including system-stress behavior.
- Recruiter: Easter egg only, at most once per session.
- Seven-click Easter egg: Recruiter summons Knight; Explorer selects Fairy with 60% probability or Knight with 40% probability; Engineer shows `stop.` and summons no entity.

### Fairy

**Meaning:** curiosity, playful exploration, and acknowledgment of genuine discovery.

**Presentation:**
- Fragmented violet-adjacent light, faint shimmer, undefined edges; never fully solid.
- Appears at the edge of vision, drifts approximately 2–3px, and shimmers without purposeful movement.
- Normally visible for approximately 1.2–1.8 seconds.
- Disappears by fragmenting outward over approximately 400ms.
- Preferred locations: uncatalogued Index nodes, Observatory Fragment widget, areas the visitor has been circling/dwelling on, and screen edges. Never the center.

**Organic triggers:**
- Genuine dwell: remain on an uncatalogued node for 6 or more seconds without clicking.
- Repeated area return: return to the same desktop region 4 or more times within 90 seconds; 40% chance.
- Quiet terminal exploration: read Signal Interface logs for 45 or more seconds without issuing commands.
- Post-cataloguing: brief appearance after a new node is catalogued. This is the intended trigger; do not replace it with arbitrary discovery-milestone thresholds.

**Cursor intervention:**
- Misdirect the cursor for 2.0–3.0 seconds.
- Cursor visually drifts 2–4px.
- Clicks register at slightly incorrect coordinates and hover states may activate on adjacent elements.
- Fairy flickers at the peripheral screen edge.
- Cursor gradually returns to normal over 600ms.
- Status message: `it was only curious.`

**Intervention triggers:**
- Attempt to click directly on Fairy.
- Repeated probing of the same hidden area.
- Artificially forcing discovery triggers.

**Mode behavior:** Explorer only. Fairy never appears in Recruiter or Engineer.

### Shared appearance, rarity, and environmental behavior

- Entities are deliberately silent. The Observatory communicates through the status bar.
- Ordinary appearance messages may use `the system noticed.` or `something was here.`
- Knight intervention message: `the system has boundaries.`
- Fairy intervention message: `it was only curious.`
- Knight appearance causes subtle global desaturation, tighter contrast, and a pause/freeze in ambient geometry.
- Fairy appearance brightens the violet accent by approximately 10–15% and makes nearby connection lines slightly more visible.
- Environmental effects decay over approximately 600ms after departure.
- A faint dotted trace may appear 30–60 seconds after departure, pointing toward the entity's origin sector. Keep it at approximately 4–6% opacity, without a label or confirmation, and for the current session only. Do not persist traces in localStorage.
- Minimum four-minute gap between appearances.
- Session appearance maxima: first visit, at most 2; visits 2–3, at most 3; visits 4–5, at most 4. After visit 5, appearances gradually decline with familiarity.
- These are maximums, never guaranteed counts. Actual appearances should be probabilistic and may be fewer, including none.
- At most one cursor intervention per entity per session. Further qualifying events may produce a brief appearance only, without another intervention.
- Trigger conditions may intentionally overlap. Coordinate them with explicit priorities/cooldowns where necessary, but do not remove valid triggers merely to make them mutually exclusive.
- The exact persistence mechanism is an implementation choice. Prefer session-scoped state for traces and intervention limits; add longer-lived history only where a demonstrated requirement needs it.

### Experience boundaries and implementation guidance

- The cursor suppression and wrong-coordinate click behavior are intentional core parts of Explorer's inhabited experience. Do not remove or neuter them in the name of conventional UX. Implement them deliberately and ensure their temporary state is reliably restored.
- Recruiter remains protected from organic entity behavior and cursor disruption.
- Engineer supports Knight behavior only; Fairy is absent.
- Keep all effects bounded to the relevant mode and experience. Clean up pointer interception, cursor offsets, timers, and environmental effects on departure, mode transition, and unmount.
- Preserve keyboard/touch usability for the rest of the portfolio. Entity behavior must not make essential navigation or content permanently inaccessible.
- Respect reduced-motion preferences without erasing the defining interaction.
- Use real visitor signals. Do not fabricate runtime measurements, terminal activity, discovery progress, or system events.
- Leave room for visual and implementation creativity where the behavior and boundaries are clear. Wireframes and older archived descriptions are references, not a demand for literal pixel-perfect reproduction.
- Build the Index contract first. The spatial view and shared Entity System can then progress in parallel against that contract; discovery interactions follow the Index model; Knight and Fairy can be implemented independently against the shared entity contract. Environmental reactions and traces are integration work.
- Keep implementation portfolio-sized. Prefer typed local data and browser/session state; no backend or elaborate persistence is implied.

### Current implementation status and work tracking

At the repository snapshot described above, the practical Explorer catalogue exists, but the full spatial Observatory Index and Knight/Fairy Entity System are not implemented. Do not mistake the existing project catalogue, Explorer feature, or Engine Room foundation for the spatial Index.

The implementation breakdown is tracked by:

- **#123** — Parent: build the spatial Observatory Index foundation.
- **#124** — Define the spatial world model and registry contract.
- **#125** — Render sectors, nodes, and connections.
- **#126** — Implement node inspection and discovery state.
- **#127** — Implement shared entity lifecycle and trigger coordination.
- **#128** — Implement Knight appearances and cursor intervention.
- **#129** — Implement Fairy appearances and cursor misdirection.
- **#130** — Add environmental reactions, departure traces, and session cleanup.

Existing related work remains separate:
- **#115** — Research and define Observatory lore, discoveries, and exploration rewards. Confirmed material in this brief takes precedence; proposed lore must be approved before becoming canon.
- **#71** — Practical Explorer project discovery experience.
- **#110** — Explorer desktop entry experience.
- **#92** — Shared window behavior/state coordination.
- **#94** — Responsive wireframe integration.
- **#98** — Mode-aware status bar and bottom status region.

Do not duplicate those issues' responsibilities. Update implementation issues if the brief changes; the brief is the current product-direction source of truth.

---

## 6. Engineering storytelling direction

Engineer Mode should feel like an investigation, not a list of blog posts.

Useful formats:

- Interactive architecture walkthroughs.
- Cause/effect investigations.
- Timelines of a problem, discovery, decision, and correction.
- Before/after system boundaries.
- Data-flow and state-transition diagrams.
- Evidence panels linking claims to implementation, tests, commits, or story sources.
- Explicit separation of what was implemented, measured, learned, and planned.

Example direction (not a locked title/spec):

**HaloTask Pro — “The Queue Is a Promise”**

- Follow an offline task mutation from local persistence through the queue to server reconciliation.
- Inspect account identity binding and session changes.
- Explore transient failure, expired session, and successful acknowledgement paths.
- Show guarantees and limitations, with evidence.
- Label explanatory models clearly when they are not live simulations.

Stories material already reviewed suggests case-study topics:

- HaloTask Pro: offline mutation lifecycle, account isolation, synchronization, history reconciliation, Growth Tree authority.
- CyberShield: TrustScan evolution, explainable scoring, service boundaries, passive-only scope, confidence and unavailable-signal handling. Some queue/worker infrastructure in its history is planned rather than implemented.
- DevLens: event capture versus presentation, EventBus/EventStore, plugin boundaries, network instrumentation, session restoration, framework independence.
- AquaVeda: cross-origin authentication, session restoration races, observer races, and test-boundary failures.

Do not present any of these as a live runtime demonstration unless actual implementation supports it.

## 7. Practical implementation workflow

Use this loop:

**Visible outcome → inspect current code → smallest useful scope → implement → proportionate checks → browser review → fix → merge → update context.**

### Build order

1. **Repository reality check** — refreshed at `4653db4`; repeat after material repository changes.
2. **Landing and mode navigation** — verify cross-session persistence and shared mode switching; first-visit boot/skip behavior is complete (#76).
3. **Recruiter journey** — finish the 90-second evaluation path, correct featured order, project proof, resume, contact, and clear navigation.
4. **Shared Projects experience** — complete index reachability, project detail, responsive behavior, and mode depth.
5. **Populate/polish strongest projects** — begin with AquaVeda, HaloTask Pro, CyberShield, and StockSphere in the agreed order; validate content and status.
6. **Explorer** — the core surface exists; complete practical category/technology discovery and project navigation under #71.
7. **Engineer** — the Engine Room foundation exists; finish shell integration and one evidence-backed inspection under #72.
8. **Profile, Lab, Certifications** — include open-source contributions as a distinct Profile section.
9. **Responsive and visual polish** — accessibility, motion, performance, typography, spacing, browser review.
10. **Deployment and release** — configure and verify contact delivery (#73), metadata/share presentation, external links, and deployed visitor journeys under #19.

Skip completed pieces. Do not rebuild existing functionality just to follow this sequence.

### Proportionate quality bar

- Run tests, type-check, lint, and build for meaningful changes; keep CI as currently configured.
- Add focused tests for non-trivial state, navigation, and data logic.
- Manually review main visitor journeys and responsive widths.
- Check keyboard access, focus behavior, and touch alternatives.
- Respect reduced motion.
- Review changed files and avoid unrelated formatting churn.
- Do not introduce broad end-to-end suites, elaborate security systems, or infrastructure without a portfolio-sized need.

### Agent task instructions

Every implementation task should state:

- User-visible outcome.
- Relevant route/component/feature.
- Existing implementation to reuse.
- Required behavior and acceptance criteria.
- Evidence/content constraints.
- Explicit out-of-scope items.
- Proportionate checks.

Agents should inspect the current branch before editing, avoid speculative rewrites, and report what they actually changed and verified. Do not ask agents to solve every unresolved product decision before starting reversible work.

## 8. Decisions intentionally left open

Do not block implementation on these unless the specific feature requires an answer:

- Whether project launches stay inside Observatory or open a separate page.
- Which AquaVeda version is the primary featured entry and how the version chain is exposed.
- Final public status and deployment URL for each project.
- Exact Profile timeline content.
- Whether any backend is needed beyond browser-local preference persistence.
- Which wireframe interactions belong in first release versus later iterations.
- Exact Engineer Mode interaction patterns and investigation selection.
- Whether a relationship map is useful after Explorer's basic browsing exists.
- Whether mobile should later adopt a richer Android-like environment.
- Final deployment/hosting decision.

For reversible implementation choices, use the simplest reasonable option and record the assumption. Ask the user before publishing factual claims, selecting public deployment status, or making a major change to the visitor experience.

## 9. Immediate next work

1. **Truth and content:** address #74 and #75. Preserve empty evidence collections until records can be reconstructed from defensible source material; correct any Recruiter claim that cannot be mapped to its evidence.
2. **Visitor experience:** first-visit boot and skip behavior are complete (#76). Continue with remaining gateway, shell, responsive, and mode-navigation polish under the relevant open issues.
3. **Contact/release readiness:** configure and verify contact delivery under #73, then complete deployed checks and metadata/link verification under #19.
4. **Runtime reliability:** investigate the Node 26 Web Storage test interaction under #77; clean the isolated lint warning under #78 when convenient.
5. **Existing feature follow-through:** coordinate #56/#58 and complete Explorer #71 and Engineer #72 without duplicating shell or project-renderer work.
6. **Original acceptance criteria:** re-evaluate #6/#7/#8 against current behavior before closing them.

**Working principle**

> Build the experience. Establish the content. Make it work. Refine the architecture when real implementation demonstrates a need.

> We are relaxing implementation requirements, not permission to misrepresent the work.
