# Mystify Observatory — Current Product & Implementation Brief

**Version:** 1.7  
**Updated:** 25 December 2026  
**Repository:** https://github.com/Mystify7777/Mystify  
**Repository snapshot:** `c71fd903a24e2f88370fc8b13e7e5edf4ae58423`  
**Status:** Current working brief for implementation agents

> This is the current working brief for product direction and implementation. It is not a constitution, a complete architecture specification, or proof that every described feature exists. Repository reality records what was present at the snapshot commit; product direction records the user's current decisions. Where they differ, preserve the product decision and record the implementation gap. The dated repository-reality, build-order, and immediate-work sections below are historical unless explicitly reconciled by the current-status update.

> **19 December 2026 update.** The owner moved visitor measurement and feedback into the first release. The [deployment roadmap](deployment-roadmap.md) superseded the original backend deferral below. The 25 December production release and post-release order are now recorded in the current-status update.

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

This is presentation order, not a claim that all four are deployed or equally mature. **AquaVeda v2 is the primary current experience.** Keep v0 and v1 as distinct historical versions in the existing Explorer and Engineer archive surfaces; do not remove them or make them compete with v2 in the main featured sequence. Preserve the explicit v0 → v1 → v2 lineage.

**Known repository mismatch:** current registry maturity flags and old project ordering do not yet encode this latest user decision. Reconcile the data before using it as the final featured sequence. Do not infer that old registry flags override this brief.

### Project detail and app launch

- Each project has a dedicated, full detail presentation.
- Prefer opening suitable project experiences inside Observatory windows. Use the existing embed-check and LiveProjectFrame implementation: inspect the registered site's framing headers, embed when permitted, show a clear blocked state when the site refuses framing, and retain the new-tab fallback. An indeterminate header check may attempt the frame, but must keep the fallback visible.
- Keep deployment verification separate from embeddability: `VERIFIED_LIVE` and `URL_RECORDED` are not interchangeable. A URL recorded but not verified must be labelled honestly even if its frame loads.
- In Explorer and Engineer, project icons use desktop-like interactions: primary click/tap launches the project experience; a secondary action opens project details. Recruiter keeps its quick-access presentation.
- Project detail remains useful when a project is unavailable, blocked, or cannot be embedded.
- On touch devices, replace right-click with an accessible context action, long-press, or explicit details control.

### Profile and contributions

- Open-source contributions are a distinct Profile section.
- Include Hacktoberfest and other community contributions here.
- Include a chronological personal timeline covering education, internship, SIH, freeCodeCamp/community contributions, and relevant project/career milestones, using only verified dates and owner-confirmed facts.
- Explorer presents this as an immersive, scroll-based narrative. Recruiter keeps a concise, quickly scannable profile by default and may expose an Immersive option; the exact behavior of that option remains open (stay within Profile or switch to Explorer).

### Deployment status and project claims

- Verify each project individually and distinguish: live/deployed, in development, completed but undeployed, archived, and planned.
- Vercel account inspection on 15 December 2026 confirmed six linked projects with verified production domains and latest production deployments in `READY`: CyberShield, HaloTask Pro, StockSphere, AquaVeda v0, AquaVeda v2, and ShopStock. The Vercel team is on the Hobby plan.
- AquaVeda v0 remains archived while its production deployment is still available; AquaVeda v1 is dormant and not deployed. DevLens is an active library (`NOT_APPLICABLE` deployment). Mystify Observatory, Sweety, and Word Wizards are active but not deployed. Good Finds is planned and not deployed.
- A Vercel `READY` deployment and verified domain establish platform deployment state, not full application health. Run a browser smoke test before describing any project as production-ready.
- Never invent deployment links, metrics, user impact, ownership, contributions, or implementation maturity.

### Wireframes and interaction scope

- The locked wireframes are strong visual and interaction references, not pixel-perfect implementation contracts.
- Preserve interactions that materially improve the experience.
- Release simplified, useful interfaces first. Revisit the full locked-wireframe interaction depth after the first release; simplify or defer complexity that blocks the visitor journeys.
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
- Persist last-selected mode and optional discovery history in the browser. Do not add a portfolio backend for the first release; revisit after release when the specific backend-dependent features are prioritized and their requirements are clear.
- Initial hosting target is Vercel Free. No Observatory deployment exists yet; configure and verify the deployment only after the content/contact/release blockers are addressed.
- Start Explorer with category/technology browsing, project cards, evolution, and related projects. A relationship map is approved when it uses explicit project/version relationships and verified engineering connections only; never infer or invent edges.
- Older project versions remain available through the existing Explorer and Engineer archive surfaces.
- Engineer Mode must not become a generic blog list. Build it as interactive, evidence-backed investigations using diagrams, timelines, cause/effect, architecture exploration, and case studies. The initial investigation sequence should cover HaloTask offline mutation lifecycle, CyberShield TrustScan, DevLens architecture, AquaVeda technical incidents, and other substantiated stories as they are researched.
- Keep intended architecture separate from verified implementation/runtime behavior.

## 3. Repository reality check

### Historical repository snapshot and housekeeping

The following implementation notes describe the `master` snapshot at **`c447f9479ba3e14003331ab9c27d6593737836ee`**, the merge commit for PR **#168** on 15 December 2026. They are historical context, not a current inventory. Use the 25 December status update and live repository for current implementation facts. PRs #142 and #143 are included in this snapshot, as are the later dock keyboard/reordering/arc changes from #164, #170, and #171.

- PR #59's repository cleanup remains in effect: historical documents are under `docs/archive/`; the conversation archive remains under `Observatory_Archive/`. Historical source material was preserved.
- PR #70 added Credentials and the Engine Room foundation.
- PRs #117 and #133 establish Engineer and Explorer desktop-first entry. Both modes begin at their desktop and open their main experiences as windows.
- PR #121 preserves mode-restricted windows while hidden during perspective switches. Their state and geometry survive and become available again when switching back.
- PR #122 established the optional fullscreen prompt, six-second Recruiter auto-entry countdown, and gateway behavior.
- PR #132 added the passive status log/terminal integration.
- PR #134 hardened window behavior, overlays, focus, and edge snapping.
- PR #135 added the diagnostics overlay and status-bar interactions.
- PR #136 mounted the Engine Room inspection ladder in the Engineer window, consolidated the investigation form, and labelled evidence.
- PR #138 added the typed Observatory Index world model/session foundation and the four mode/gateway background images.
- PR #139 added the shared Entity Runtime foundation. Its existence does **not** authorize activating the deferred Knight/Fairy experience in the first release.
- PR #140 added live-project desktop icons and project windows.
- PR #141 replaced the separate Recruiter loader with the shared entrance and shortened the global intro to approximately 4.8 seconds.
- PR #142 merged Explorer project-opening behavior and made its catalogue layout follow the resizable window width.
- PR #143 merged Recruiter dashboard panel styling and layout.
- PR #168 added shared ambient breathing across modes and Explorer-only idle drift.
- PR #164 added dock keyboard navigation/focus behavior; PR #170 added dock reordering with fixed Recruiter order, session-only Explorer order, and persisted Engineer order; PR #171 added dock arc geometry and drag-time arc recalculation.
- The four production backgrounds are present at `public/images/backgrounds/{gateway,recruiter,explorer,engineer}.webp`. Their presence and repository sizes are verified; visual contrast/crop review against the live shell remains outstanding under #93/#94.
- PR #99's Dock work landed in PR #100; status-bar work continued through PR #102, #132, and #135. Reconcile parent/child issue states rather than reopening completed implementation.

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
- Shared global intro, mode gateway, status bar, status strip, dock, notifications, command palette, window manager, diagnostics surface, app registry, and shared app lifecycle exist.
- Dark visual foundation and responsive Tailwind layout exist. CSS variables and mode accents remain the presentation foundation.
- Four mode/gateway WebP backgrounds are committed under `public/images/backgrounds/`; the environment component selects them by mode and retains gradient fallbacks. Final visual QA is still required.

**Gateway and mode entry**

- Recruiter is preselected and recommended. A six-second inactivity countdown enters Recruiter unless interaction cancels it.
- The shared global intro is approximately 4.8 seconds after PR #141; Skip is available immediately and reduced-motion behavior remains abbreviated.
- Explorer and Engineer have distinct short, skippable mode entrance sequences, then land on their own desktop surfaces.
- Mode state is held in Zustand and persisted through browser `localStorage`.
- Mode-restricted windows remain mounted but hidden across switches, preserving local state and geometry.
- Optional fullscreen behavior remains supported where the browser allows it.

**Recruiter**

- The Recruiter dashboard presents Profile, Projects, and Resume/Contact quick-access modules.
- The modules use shared app/window actions rather than owning duplicate project/profile views.
- The three flagship projects remain a distinct concept from the four-item Featured catalogue. Keep the exact flagship sequence and Featured order separate.
- PR #143 is an open styling refinement and is not part of master yet.

**Projects and live project windows**

- The shared registry-backed Projects index and project detail renderer exist.
- Project view models apply mode-specific depth while preserving shared project facts.
- AquaVeda v0 → v1 → v2 evolution data exists.
- PR #140 added desktop icons and windows for projects with verified live destinations. Do not infer deployment status from the presence of an icon; the registry's verified status remains authoritative.
- PR #142 improved Explorer project-opening behavior and responsive layout inside resizable windows.
- Remaining navigation, viewport, hydration, and accessibility follow-through is tracked by #56/#58 and integrated acceptance.

**Explorer**

- Explorer has a desktop-first entry and a practical catalogue with search/filtering and project inspection.
- The catalogue remains the direct, reliable route to all portfolio projects.
- The spatial Observatory Index world model is implemented in `src/features/observatory-index/` by PR #138. Its static world references existing project/app records and derives supported connections (version, shared technology, investigation) rather than copying project content.
- The spatial Index UI and discovery interactions are not yet implemented; see #123/#125/#126.
- The approved Explorer navigation areas are Observatory Index, Project Constellations, Evidence Archive, Signals / Recent Traces, and Explorer Terminal. Approval of the information architecture does not mean every destination is implemented.
- Explorer discovery history is approved for browser-local `localStorage`, with a clear-history action. It must remain optional and never gate access to portfolio content.

**Engineer**

- Engineer has a desktop-first entry, Terminal/status log, diagnostics/chaos controls, and an Engine Room window.
- PR #136 mounts the five-step Engine Room ladder in the Engineer window, shares the investigation form, and labels evidence.
- The first evidence-backed inspection and truthful separation of implementation facts, authored explanations, and modeled diagrams remain tracked by #72.

**Profile, Credentials, Lab, and other apps**

- Profile is registered and reachable through the shell; its content/provenance/contribution audit remains #88.
- Credentials is registered and reachable. SIH 2024 finalist verification remains #75; retain an explicitly unverified state if no authoritative source is found.
- Lab exists as a feature area but should not expand ahead of the primary visitor journeys without a concrete portfolio benefit.
- Contact API has an intentional not-configured path. Production delivery remains unverified under #73.
- Resume PDF is present at `public/resume.pdf`.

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

### Current backlog and release follow-ups — 15 December 2026

The following is the current issue map, not a claim that every acceptance criterion has been re-tested on the deployed site. See the Roadmap issue #144 for the ordered execution path.

**Release/content blockers**

- **#74** — reconcile project facts, deployment status, technology completeness, engineering evidence, and Recruiter claims. PR #106 added an audit, but owner-approved factual cleanup remains necessary.
- **#73** — configure and verify production contact delivery. The last documented state was `not_configured`; do not call contact production-ready until a controlled delivery succeeds.
- **#75** — verify the SIH 2024 finalist record or retain the unverified status.
- **#93** — finish image integration review: inspect the four committed backgrounds in the actual shell, check contrast/crops on desktop and mobile, tune `--env-focus`, and keep gradient fallbacks.
- **#94** — integrated desktop/tablet/mobile review across gateway, Recruiter, Explorer, Engineer, windows, dock, status regions, safe areas, focus, and reduced motion.
- **#19** — final production deployment/readiness after blockers are resolved.

**Core visitor journeys**

- **#90** — Recruiter dashboard refinement landed in PR #143; integrated acceptance remains.
- **#56** — project index discoverability, viewport behavior, narrow-screen visualization labels, hydration issue, and accessible descriptions; PR #142 landed part of the Explorer opening/responsive work.
- **#58** — shared Projects navigation and mode integration; verify against current desktop/live-project flows and #142 before closing.
- **#71** — practical Explorer discovery/filtering; preserve real-data-only categories and the five approved Explorer areas.
- **#88** — verify Profile provenance, URLs, contribution wording, and all-mode access.
- **#89** — finish accessible, responsive Explorer filter/group disclosure behavior.
- **#92** — final acceptance of window/widget behavior after PRs #101, #121, and #134; preserve hidden mode-restricted windows and their state.
- **#98** — final acceptance of mode-aware status bar/status strip after PRs #102, #132, and #135.
- **#91** — shell chrome integration umbrella; close after #98 and the dock integration are verified together.
- **#18** — final visual/interaction polish after core journeys and responsive integration.

**Explorer spatial extension**

- **#123** — parent for the spatial Index.
- **#125** — render sectors, nodes, and factual connections from the PR #138 world model.
- **#126** — node inspection, discovery events, local history, and clear-history.
- **#131** — shared ambient motion implemented by PR #168; integrated review remains under #94.
- **#145** — source research complete; evidence-backed chapter proposed in Stories PR #16. Discovery record remains a separate #126 task.
- Entity implementation #128–#130 is deferred from first release by owner decision. PR #139's shared runtime is present but dormant.

**Quality/performance cleanup**

- **#77** — resolve Node 26 Web Storage test-runner compatibility or explicitly define the tested Node boundary. CI's Node 20 path is the current supported gate.
- **#78** — remove the isolated ESLint anonymous-export warning.
- **#113** — remeasure development startup and first-route compilation before optimizing; historical numbers are not production performance evidence.

**Completed/superseded work to reconcile**

- #72 Engine Room integration and first evidence-backed inspection completed by PR #136.
- #114 mode boot sequences are implemented by the shared mode-boot components and Explorer/Engineer desktop entry.
- #115 research is complete; owner decisions are incorporated in Section 5.
- #116 production backgrounds have been generated and committed; visual review remains #93/#94.
- #124 world model landed in PR #138.
- #127 shared entity runtime foundation landed in PR #139, but runtime use is deferred.
- #99 dock implementation landed in PR #100.
- #76 first-visit intro behavior was superseded by PR #141's shorter shared intro.
- Older issues have now been reconciled: #6 was superseded by the dashboard direction; #7/#8/#11 are completed. #91 remains the shell integration umbrella until #98 and the combined dock/status composition are verified.

PR #142 (Explorer project opening/responsive layout) and PR #143 (Recruiter dashboard refinement) are merged. PR #168 added the shared ambient motion system. PR #164 added dock keyboard navigation/focus behavior, and PR #170 added mode-specific dock reordering: fixed in Recruiter, page-session-only in Explorer, and localStorage-persisted in Engineer. These merged features still need integrated visual and interaction acceptance.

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

## 5. Explorer Index, discovery, and deferred entities

This section incorporates the research proposal at `docs/design/explorer-discovery-research-proposal.md` and the owner's decisions recorded on 13 December 2026 in #115. The practical portfolio remains the priority.

### Product intent

Explorer should be a curiosity-led map of real work and real engineering knowledge, not a game layered over a portfolio. Discoveries reveal existing truths; they are evidence, not rewards. Exploration outcomes are useful information, not points, badges, streaks, loot, or gated access.

The practical project catalogue remains available and direct. Optional exploration must never be required to reach projects, resume, contact, or other important content.

### Approved Explorer areas

The owner approved all five proposed areas:

1. **Observatory Index** — a spatial overview of what exists and how records connect.
2. **Project Constellations** — browse projects by type, status, technology, and supported evolution.
3. **Evidence Archive** — inspect engineering stories and supporting material.
4. **Signals / Recent Traces** — revisit discoveries already opened by the visitor; do not imply live telemetry.
5. **Explorer Terminal** — optional search/navigation over existing records; it is not the only route to content.

These are approved navigation areas, not a mandate to invent fictional locations or make all five elaborate applications before release.

### Discovery rules

- Discoveries are evidence that reveal truths that already exist.
- Use three presentation classes: **Connection discovered**, **Evidence revealed**, and **Context revealed**.
- Hide the path to understanding when useful, never the underlying truth or essential portfolio access.
- Do not add points, leaderboards, streaks, daily rewards, random loot, countdowns, completion pressure, or gated project access.
- Persist opened discovery IDs in browser `localStorage`; provide a clear-history action. No accounts, analytics, or backend persistence.
- Use only source-backed project/version relationships, shared technologies, investigations, and engineering stories.
- Do not create a Discovery record merely because the UI has a discovery affordance.

### First discovery paths

- **AquaVeda v0 → v1 → v2** is the first approved discovery path.
- **HaloTask evolution** is a second candidate path. Commit history now corroborates the Codeveda-era vanilla HTML/CSS/JavaScript predecessor, the exact V2 files retained in the current repository, and the client/server rebuild. The source-grounded chapter is proposed in [Stories PR #16](https://github.com/Mystify7777/stories/pull/16). Add the discovery only after the chapter is reviewed/merged and the path is grounded in the verified chronology.
- Any discovery must distinguish verified chronology from interpretation and unresolved gaps.

### Observatory Index model

The world model is implemented by PR #138 in `src/features/observatory-index/`.

- **World data** is static/frozen: sectors, nodes, connections, and content references.
- **Session data** is mutable and refers to world nodes by stable ID; it does not copy project facts.
- Nodes reference existing project records or Observatory apps.
- Connections must carry a factual basis: registry version lineage, shared listed technologies, or a documented Engine Room investigation.
- Current sectors group actual project types (Applications, Systems, Libraries, Experiments) plus Engineering tools. They are practical groupings, not fictional lore.
- The model is not a generic graph engine and does not replace Explorer's catalogue.
- #124 (world model) is implemented. #125 (spatial rendering) and #126 (node inspection/discovery state) remain.

### Entity system — explicitly deferred from first release

The archived design contains detailed Knight/Fairy behavior, including environmental reactions and cursor intervention. The shared runtime foundation landed in PR #139, but the owner approved deferring the entity system from the first release.

Therefore:

- Do not activate Knight/Fairy appearances, entity-driven content, cursor suppression, wrong-coordinate clicks, or character/mascot behavior in the initial release.
- Do not let entity work block the spatial Index, discovery paths, responsive behavior, or release.
- Keep the merged runtime dormant and avoid building UI around it in the first release.
- #127's shared runtime foundation is implemented. #128–#130 are deferred and should remain out of the first-release critical path.
- If entities are reconsidered later, reopen the design decision first. Any future interaction must be reviewed for usability, accessibility, and user control rather than inheriting disruptive cursor behavior automatically.

### Ambient motion

PR #168 implemented the shared ambient motion language across all three modes. Breathing geometry is present in each mode at different intensities; idle drift is Explorer-only. It animates only opacity/transform, pauses in hidden tabs, respects system and app reduced-motion settings, and simplifies on phones. It must not fabricate system activity, change content while idle, or compete with reading. Validate the experience during #94 integrated visual/responsive review. Index-specific node/connection motion remains a separate future concern.

### Implementation boundaries

- The Index, discovery state, and practical Explorer catalogue have separate responsibilities.
- Keep content grounded in registry projects, verified engineering stories, and approved Observatory material.
- Keep all essential portfolio navigation available without optional discovery.
- Prefer typed local data and browser-local state; no backend is implied.
- Keep implementation portfolio-sized. Do not build generic graph infrastructure, analytics, or an elaborate simulation.
- The locked wireframe pages 5–6 are visual/interaction references. Their entity and progression panels do not override the later approved deferral and evidence-first discovery rules.

### Work tracking

- **#115** — research and owner decisions complete.
- **#123** — spatial Index parent.
- **#124** — world model implemented by PR #138.
- **#125** — spatial Index rendering remains.
- **#126** — node inspection and local discovery state remain.
- **#127** — shared entity runtime foundation implemented by PR #139; dormant for first release.
- **#128–#130** — entity appearances, interventions, reactions, and traces deferred.
- **#131** — shared ambient motion implemented by PR #168; integrated visual/reduced-motion review remains under #94.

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

1. **Repository reality check** — the `4653db4` note is historical. Refresh from current `master` before implementation.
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

## 8. Decisions still open

Do not block implementation on these unless the specific feature requires an answer:

- **Profile Immersive option — decided 16 December 2026:** Keep the visitor in Recruiter mode and switch the existing Profile window into its scroll-based immersive narration. Do not switch modes or open a separate Explorer experience. Preserve a clear way to return to the concise Profile presentation.
- **Dock order persistence:** PR #170 currently fixes the Recruiter dock, keeps Explorer order for the current page session, and persists Engineer order in localStorage. Is that intentional, or should Explorer also persist its order across visits? Recommended default: keep the current mode-specific behavior unless visitors demonstrate a need for more settings.
- **Ambient motion acceptance:** PR #168 now applies restrained breathing across all modes and idle drift only in Explorer. Confirm the visual intensity during integrated review; no new architecture decision is needed.
- **Application health:** Vercel `READY` confirms a production deployment and verified domain, not working visitor flows. Complete browser smoke tests under #94/#19 before calling projects production-ready.
- **Deployment setup:** Vercel Free is the initial target, but deployment, environment variables, contact delivery, and production verification remain to be done.

For reversible implementation choices, use the simplest reasonable option and record the assumption. Ask the user before publishing factual claims, selecting public deployment status, or making a major change to the visitor experience.

## 9. Current status and next work — 25 December 2026

### Release and repository baseline

- Current `master` is **`c71fd903a24e2f88370fc8b13e7e5edf4ae58423`**. This commit updates the public README and adds `CUSTOMIZE.md`.
- The public production release is **1.1.0** at `https://mystify-observatory.vercel.app`. The first production deployment was recorded from `prod` commit `980e980` through PRs #274 and #275. Core Preview and public-site smoke checks passed; hosted GitHub sign-in was confirmed to load the owner dashboard.
- PR #280 merged into `master` after the 1.1.0 release. It adds a **simulated terminal recovery/easter-egg experience**; it is not part of the current production release until promoted through the release process. Its deletion/recovery behavior is a simulation, never real filesystem or system activity.
- `package.json` currently reports version `1.1.0`; Node.js 24 and npm are the documented local baseline. The app and private `@mystify/insights` workspace build from the root lockfile.
- Recruiter presentation order is now implemented in `src/features/recruiter/flagship-content.ts`: AquaVeda v2, HaloTask Pro, CyberShield, StockSphere. This four-project presentation sequence is distinct from the three-project `FLAGSHIP_SEQUENCE` (CyberShield, HaloTask Pro, StockSphere), which represents registry flagship membership. Do not conflate the two.
- The registry currently contains 12 project records, including historical versions. The typed registry and case-study/evidence data remain the source of project facts; do not use the README count as permission to infer completeness or maturity.

### Production follow-up and active roadmap

The new [post-release roadmap #282](https://github.com/Mystify7777/Mystify/issues/282) replaces the launch plan in #144 and #19. Its ordered checks are:

1. #283 — verify public Visitor insights on `master` and `prod`.
2. #284 — automate the Recruiter journey and release smoke checks.
3. #285 — verify owner access, privacy and API safeguards.
4. #286 — automate dependency updates and secret checks.
5. #287 — rehearse database recovery and monitor failed operations.
6. #288 — measure production performance and enforce budgets.
7. #289 — verify keyboard, touch and screen-reader journeys.
8. #290 — verify shareable project links and evidence destinations.
9. #291 — protect feature boundaries and persisted visitor state.
10. #292 — maintain concise README and active documentation.
11. #293 — evaluate faster Recruiter entry and consent-aware reporting.

Issue #276 remains open for extended hosted checks. Core smoke coverage sampled 320, 390, 568, 768 and 1366px across all three modes without page-wide overflow or broken image elements. Remaining checks include the first scheduled retention invocation, populated dashboard/CSV and inbox actions, session expiry/sign-out/wrong-account denial, physical touch devices and additional browsers, and every external project/evidence destination. Do not describe those follow-ups as already passed.

The roadmap also carries forward shell acceptance: #56, #89, #92, #98 and #164 before #91, #94 and #18, including the previously identified 320×568, 390×844, 844×390, 768×1024, 1280×720 and 1366×768 viewports. Content work remains #145/#148, then #180/#200/#201, with two-way project navigation under #202 and sign-off #174. Spatial Index remains later: #125, #126, then #165. The entity interactions #128–#130 remain deferred pending an explicit scope/accessibility review.

### Mobile browser Back — proposed next interaction

A shell-level, history-backed mobile app navigation model has been proposed, but is **not yet implemented or tracked by a dedicated issue**. The intended behavior is: on compact screens, opening an app adds a namespaced browser-history entry without changing the URL; Back closes the foreground app and restores the prior app; once the app stack is empty, browser Back resumes normal navigation. The close control must consume its matching app-history entry. Preserve Next.js-owned history state, normalize stale entries after reload because window state is not persisted, leave desktop behavior unchanged, and preserve `?project=<id>` deep links. Before implementation, create a focused task under the integrated mobile work and test direct entry, multiple apps, Back/Forward, manual close, minimized/restored windows, reload, deep links and desktop behavior.

### Documentation and source-of-truth rules

- This brief is updated to the current `master` SHA above. Refresh the snapshot and this section after material merges/releases.
- `docs/deployment-roadmap.md` still contains a 19 December baseline and pre-release language. It is historical planning context; #282 is the current post-release order. Reconcile or clearly archive the old roadmap before treating it as operational guidance.
- README is the visitor/developer entry point. `CUSTOMIZE.md` is the personalization guide. `docs/engineering/insights.md` remains the backend/measurement runbook. The README and brief must not imply that post-release checks are complete.
- Earlier sections describing a not-yet-deployed application, unconfigured contact webhook, pre-release issue order, and the 15 December implementation snapshot are historical notes. Do not use them as current status without checking the live source.

**Current working order:** begin with #283 and the focused mobile Back design/task; continue the ordered #282 acceptance checks and the integrated responsive pass. Keep optional Explorer Index and terminal/artwork enhancements behind core visitor journeys and production verification.

**Working principle**

> Build the experience. Establish the content. Make it work. Refine the architecture when real implementation demonstrates a need.

> We are relaxing implementation requirements, not permission to misrepresent the work.
