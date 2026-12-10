# Mystify Observatory — Current Product & Implementation Brief

**Version:** 1.0  
**Updated:** 10 December 2026  
**Repository:** https://github.com/Mystify7777/Mystify  
**Baseline commit:** `6fab42dfd0f891e1e28d87cdaa2a484fbb3be0c1` (PR #59 merge)  
**Status:** Working brief for implementation agents

> This is the current working brief for product direction and implementation. It is not a constitution, a complete architecture specification, or proof that every described feature exists. Repository reality records what was present at the baseline commit; product direction records the user's current decisions. Where they differ, preserve the product decision and record the implementation gap.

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

- A first-time visitor chooses Recruiter, Explorer, or Engineer.
- Recruiter is the recommended starting point for first-time visitors.
- Explain that the visitor can switch modes later.
- On consecutive visits, restore the visitor's last selected mode.
- A shared mode-switch control should remain available after entering a mode.

**Implementation note:** current code persists mode in `sessionStorage`, which survives navigation/reloads within a tab session but does not reliably restore choice across separate visits/browser sessions. Move to `localStorage` or another proportionate persistent mechanism. Do not claim this requirement is already satisfied.

### Mode presentation

- The three modes should feel like one Observatory but have distinct atmospheres.
- Shared controls and underlying application behavior remain consistent.
- Recruiter is the clearest and quickest path.
- Explorer and Engineer can use more exploratory/technical presentation without becoming separate applications.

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

### Baseline and housekeeping

PR **#59** (`chore: clean up repository and simplify CI`) was merged on 10 December 2026.

- Merge commit: `6fab42dfd0f891e1e28d87cdaa2a484fbb3be0c1`
- The PR branch's Quality workflow passed.
- Post-merge Quality workflow run **#237** completed successfully.
- Historical documents were moved under `docs/archive/`; no historical source files were deleted.
- Prettier remains available through `npm run format`, but is no longer a push/PR quality gate.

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

### What is implemented at the baseline commit

**Application and shell**

- Home route renders `ObservatoryShell`.
- Global Observatory boot sequence precedes the main experience.
- Status bar, window manager, dock, notifications, command palette, and registered app contracts exist.
- Dark visual foundation and responsive Tailwind layout exist.
- CSS custom properties and Tailwind color tokens exist, although some values are duplicated rather than derived from one token source.

**Mode gateway**

- Selector presents Recruiter, Explorer, and Engineer; Recruiter is visibly recommended.
- Keyboard arrow navigation and responsive card layout exist.
- Mode is committed when the visitor enters.
- Mode state is held in Zustand and persisted through `sessionStorage`.
- Recruiter has its own boot sequence.
- Explorer and Engineer currently reach a placeholder/reserved-mode surface, not finished experiences.
- A consistent, always-available mode-switch control is not yet implemented across all modes.

**Recruiter**

- Recruiter workspace contains evidence card, flagship sequence, cross-project signal, and contact card.
- Project selection from Recruiter can open the shared Projects window.
- PR #39's review summary is historical evidence about that PR's scope, not a complete assessment of the current Recruiter workspace.

**Projects**

- Shared Projects app exists with registry-backed index and shared project detail renderer.
- Project view models apply mode depth rules.
- Project visualization and AquaVeda evolution-chain presentation exist.
- Project navigation uses stable project IDs and includes back-to-index and missing-project handling.
- Shell coordinates the Projects window and project commands.
- Full mode integration and reliable reachability from Explorer/Engineer remain open work, tracked by Issues #58 and #56.
- Recheck original #7/#8 acceptance criteria before closing them.

**Profile**

- Profile app component, view model, typed authored content, and sections exist.
- Current profile content includes education, Category Integrity as a candidate identity, separations, project lessons, scope steps, candidate pattern, and selected achievements.
- Content source comments refer to Master Context v2. Do not assume every desired Profile section, especially open-source contributions and a full timeline, is already presented.
- Verify app reachability and end-to-end integration before calling Profile complete.

**Other**

- Contact API route and tests exist.
- Resume PDF is present at `public/resume.pdf`.
- Placeholder Foundation window exists to exercise shared app/window lifecycle.
- No finished Explorer environment, Engineer/Engine Room investigation experience, Lab, or Certifications experience was confirmed in this check.

### Current registry snapshot

At the baseline commit, `src/data/registry/data.ts` contains:

- **12 Project records**, including three distinct AquaVeda records (v0, v1, v2).
- **0 Constraint records**.
- **0 Tradeoff records**.
- **0 Observation records**.
- **1 Pattern record**: Category Integrity (`pat-01`), marked `DERIVED`.
- **0 Discovery records**.

The Pattern has no supporting Observation records in the current arrays. Do not present it as a validated derived pattern. Profile code presents Category Integrity as a candidate.

Project IDs: `cybershield`, `halotask`, `stocksphere`, `aquaveda-v0`, `aquaveda-v1`, `aquaveda-v2`, `devlens`, `mystify`, `shopstock`, `sweety`, `good-finds`, and `word-wizards`.

These are repository counts, not a claim that the portfolio should display raw registry totals. Do not recreate unsupported August 2026 population counts from older context documents.

### Immediate known gaps from the issue tracker

- **#58 — Complete mode integration and project navigation:** Projects must be reachable in all three modes using the same project data and renderer, with correct depth boundaries.
- **#56 — Index reachability and responsive shell polish:** command-palette discoverability, window positioning, mobile visualization label readability, accessible descriptions, and investigation of a reported first-load hydration error (#418).
- **#6 — Recruiter flagship cards/contact completion:** recheck acceptance against current implementation.
- **#7/#8 — Shared project view engine and project index:** recheck original acceptance criteria before closing.
- Explorer, Engineer, Profile, Lab, Certifications, and release work remain in the backlog. Reassess older issue scopes against this brief before assigning implementation; the old blueprint is not a mandatory build sequence.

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

## 5. Engineering storytelling direction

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

## 6. Practical implementation workflow

Use this loop:

**Visible outcome → inspect current code → smallest useful scope → implement → proportionate checks → browser review → fix → merge → update context.**

### Build order

1. **Repository reality check** — complete for this baseline; repeat only when repository materially changes.
2. **Landing and mode navigation** — polish first-visit gateway, explanatory copy, persistence, shared mode switching, and responsive behavior.
3. **Recruiter journey** — finish the 90-second evaluation path, correct featured order, project proof, resume, contact, and clear navigation.
4. **Shared Projects experience** — complete index reachability, project detail, responsive behavior, and mode depth.
5. **Populate/polish strongest projects** — begin with AquaVeda, HaloTask Pro, CyberShield, and StockSphere in the agreed order; validate content and status.
6. **Explorer** — categories, technologies, project cards, evolution, related work; relationship map only if it adds real value.
7. **Engineer** — evidence-backed interactive investigations and technical inspection.
8. **Profile, Lab, Certifications** — include open-source contributions as a distinct Profile section.
9. **Responsive and visual polish** — accessibility, motion, performance, typography, spacing, browser review.
10. **Deployment and release** — after a meaningful experience is complete; verify every public link and project status with the user.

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

## 7. Decisions intentionally left open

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

## 8. Immediate next work

1. Reconcile Issue #56 and #58 scope; keep shell reachability and mode integration distinct but coordinated.
2. Make the mode gateway satisfy first-visit and return-visit behavior, including persistence across visits and a visible shared mode switch.
3. Ensure shared Projects is reachable from all three modes before investing in full Explorer/Engineer surfaces.
4. Align Recruiter featured content with the current order and confirm project status/links before presenting them as live.
5. Start Explorer with useful category/technology browsing.
6. Build Engineer Mode as a small number of excellent, evidence-backed investigations rather than a generic article feed.

**Working principle**

> Build the experience. Establish the content. Make it work. Refine the architecture when real implementation demonstrates a need.

> We are relaxing implementation requirements, not permission to misrepresent the work.
