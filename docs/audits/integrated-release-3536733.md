# Integrated portfolio release audit

19 December 2026 · build `3536733` · branch `codex/observatory-backend`

**Hold production.** The portfolio, private dashboard and limited visitor summary work together locally. Resolve the entry, contact and credential issues below before release. This audit covers the integrated local production build with insights enabled. It does not authorize deployment.

## Priority findings and acceptance tests

### 1. First click can leave the gateway open

Reproduced twice at 1366×768 in the in-app browser, including a fresh local origin with `/?project=aquaveda-v1`. Choose normal view. During the six-second countdown, click **Enter Recruiter** once. The automatic entry status changes to cancelled and the button stays focused. A second click or Enter on the focused button works. The requested v1 record then opens correctly.

In [mode-selector.tsx](../../src/components/modes/mode-selector.tsx), the capture listener cancels on pointer down, removing the countdown before the button handles click. A layout shift is a plausible cause. Verify with pointer events before changing the handler. Retest at desktop and phone sizes. One activation should open the chosen mode, selecting a different card should cancel auto-entry, and an untouched countdown should still work.

### 2. Contact cannot deliver in the audited environment

The Recruiter contact form opens and offers Send. Local `POST /api/contact` with an empty JSON object returned `503 not_configured`. The [route](../../src/app/api/contact/route.ts) checks webhook configuration before validating the body. No message was sent. Delivery remains unverified. Use the approved destination for a receipt test in the target environment. Verify retry and duplicate suppression, or omit the form and retain clear contact links while delivery is unavailable.

### 3. Credential wording differs

[Recruiter](../../src/features/recruiter/recruiter-content.ts) displays “CGPA 8.4 · SIH 2024 Finalist”. [Credentials](../../src/data/certifications/data.ts) displays “Software Grand Finale Participant” and links a participation certificate. Confirm the supported wording and reconcile both views, the test and the source résumé. The PDF is unchanged from the [roadmap baseline](../deployment-roadmap.md). Its HTTP response matched the 47,010-byte file exactly. The underlying claims, including CGPA and team count, still need owner verification.

### 4. A public command opens a development placeholder

In Explorer, open Commands, search for “foundation” and press Enter. A window says “Placeholder application surface.” Remove the [command registration](../../src/components/shell/observatory-shell.tsx) from public builds and check both command discovery and keyboard execution. Preserve the functional Assistant guide. Its live chat controls are visibly disabled.

### 5. Presentation and launch metadata

- At 1366×768 the fixed dock covers part of the Recruiter project list on entry. Lower projects and actions require scrolling. Check end-of-scroll clearance and keyboard focus before changing the layout. At 390×844 the dock scrolls horizontally, placing Commands beyond the initial view. Project actions are reachable by scrolling inside the sheet.
- At 390×844 with mouse input, minimize and close measured 28×28 CSS pixels. Verify coarse-pointer sizing on hardware. The phone-sized viewport alone does not establish touch behavior.
- The Journey first chapter shows “Master Context v2 §5.1” twice. Replace internal references with meaningful source descriptions or move them into a disclosure. Review the Recruiter side panel’s “Static portfolio” wording now that feedback and reporting are connected.
- The [page metadata](../../src/app/layout.tsx) has a title and generic description. Root HTML had no canonical URL, icon, Open Graph, Twitter card or explicit robots metadata. Decide the indexing policy and add the actual production origin and share image when known. Keep the owner page private.

## Verification record

| Area | Observed result |
| --- | --- |
| Desktop · 1366×768 and 1280×800 | Opened the three perspectives, inspected the featured order, minimized and restored Projects, and followed an investigation into its source walkthrough. The status bar reported weather unavailable during the run. No browser errors were recorded in the sampled paths. |
| Tablet · 768×1024 | Perspective switcher and Explorer desktop fit. Followed AquaVeda v2 → v0 → v1 → v2 and handed v2 to Engineer. Source walkthrough and evidence links appeared. External evidence content was not individually audited. |
| Phone · 390×844 | Opened project actions, Contact, Credentials, Assistant, feedback and Journey. The feedback checkbox was off by default. Escape returned focus to Feedback & privacy. Reduced motion and returning Explorer preference worked. No page-wide horizontal overflow in sampled views. |
| Shell | Opened Profile and Lab. Changed Explorer backgrounds through the context menu. Cancelled Reset safely. Explorer command palette and Engineer terminal both opened the summary. The low-volume state withheld figures. Escape returned focus to Terminal. |
| Project destinations | The six registered Vercel homepages returned HTTP 200 on direct GET. AquaVeda v2 sent X-Frame-Options DENY. Opening the project displayed the blocked-embed explanation and the correct external link. StockSphere returned the generic document title “frontend”. These checks cover reachability only. |
| Owner dashboard | Existing authenticated session opened the overview. Switched from 7 to 30 days, selected Projects and Engineer, and verified the export target retained both filters. The empty-state dashboard fit desktop and phone widths. No private messages were exported or modified. |
| Anonymous access | Owner returned the sign-in page with private, no-store caching. All five CSV types returned HTTP 401 without a session. |
| Regression evidence | The preceding integration run on the identical source tree passed 1,731 tests in 134 files, plus 38 rerun with visitor features enabled. TypeScript, ESLint and the production build passed. This audit used that build and did not rerun the full suite. |

## Remaining release checks

Recheck findings above after fixes. Test on physical touch devices and additional browsers, verify keyboard focus and contrast across all backgrounds including image failure, and compare with the approved wireframes. Use isolated test data to exercise populated charts, feedback persistence, CSV downloads, consent timing and database outage recovery. Rehearse OAuth expiry, sign-out, wrong-account denial, production role grants and contact receipt on a stable preview origin. No changes to application behavior, credentials, database records, issue state or deployments were required by this audit.
