# Mystify Observatory release roadmap

19 December 2026 · baseline [master 1db27bf](https://github.com/Mystify7777/Mystify/tree/1db27bf) · production on hold

**Release decision.** Ship the three perspectives, working contact, visitor analytics and private feedback together. This owner request supersedes the backend deferral in [brief §2](MYSTIFY_OBSERVATORY_CURRENT_BRIEF.md) and [#144](https://github.com/Mystify7777/Mystify/issues/144). Keep typed project content, discovery state and the session monitor independent of reporting. The [presentation spec](design/project-presentation-spec.md), [featured-four decision](../Documentation/decisions/0002-recruiter-featured-four.md) and [evidence audit](audits/74-content-audit.md) still govern what visitors see. The older constitution, conversation archives, architecture and wireframes provide context. Never present simulations as measurements.

## Order of work

| Order | Deliverable | Evidence required to move on |
| --- | --- | --- |
| 1 | Reproducible baseline and local data path | Node 24, one lockfile, one root Next.js build. Exercise both POST routes against disposable Postgres, verify opt-in, idle and focus accounting, retries, reset, failure states, reports and pruning. See [backend runbook](engineering/insights.md). |
| 2 | Correct public claims and prove contact | Resolve #148, #73 and the source résumé below. Check actual receipt using an approved destination. A successful HTTP status alone cannot prove delivery. |
| 3 | Accept the integrated shell | Complete the checks below on the combined change. Include the read-only Trash archive merged in #222. Run clean install, tests, type-check, lint and build. Record commit, screenshots, viewport, failures and retest results in the relevant issues. |
| 4 | Isolated preview, only after local acceptance and release approval | Connect the repository root to **one** Next.js Vercel project. Select Node 24, separate Preview and Production data and secrets, disable automatic production rollout during setup. Migrate preview first. Prove write, read, exclusion and failure paths. No production data in previews. |
| 5 | Controlled release under [#19](https://github.com/Mystify7777/Mystify/issues/19) | Approve the domain, privacy copy, retention job, resource limits and recovery owner. Back up the database, migrate additively, deploy the reviewed commit with production configuration, repeat smoke tests and check real reports. Record the known-good deployment ID and schema version. |

Steps 2 and 3 can run alongside local backend work. Only start 4 when all three pass. No Vercel sign-in is needed for local work. At handoff use the owner's Vercel team and GitHub repository access, a managed Postgres integration with scoped credentials and the approved contact webhook. Enter secrets through the environment manager.

## Acceptance checklist

- [ ] **Truth and delivery.** #74, #75 and #88 closed. The dashboard and its test still say “SIH 2024 Finalist” at baseline, as does `public/resume.pdf`. Reconcile both with “Software Grand Finale Participant” in Credentials, verify the résumé's team count and confirm the résumé is current before keeping CGPA 8.4. Preserve AquaVeda v2 → HaloTask Pro → CyberShield → StockSphere and the distinct v0/v1 history. #218 already added role information. Test contact success, missing configuration, bad input, throttling and provider failure.
- [ ] **Recruiter in 90 seconds.** From first entry, skip or use the gateway, read identity and contribution, inspect a case study and its proof, download the actual PDF and reach Contact. Recheck returning mode and shared project links. Remove public placeholder actions such as “Open Foundation”. Verify title, description, canonical domain, icon, share image, indexing policy and link health. At baseline only basic title and description exist.
- [ ] **Shell.** #56, #92 and #98 feed #91. Test after scrolling, minimizing, restoring, switching modes and returning. Restricted windows must preserve state. Check keyboard focus, Escape, palette discovery, touch, status strip, dock labels and navigation (#164). Verify #89 grouped filters and #180 responsive project actions under #174. Check blocked embeds and new-tab fallback. Do not infer live health from a registered URL.
- [ ] **Integrated review.** #94 then #18. Compare the locked wireframe with desktop, tablet and 390×844. Check all four backgrounds including fallback, contrast, motion reduction, layering and reachable controls. #93 is closed but this review remains. In Explorer follow a version path. In Engineer inspect a sourced investigation. Also open Profile, Journey, Lab, Credentials, Terminal, Feedback and Reset.
- [ ] **Operational rehearsal.** Verify feedback without analytics, duplicate suppression and safe failure if storage is offline. With an opted-in test browser switch modes and projects, idle, hide the tab, opt out and reset. Compare recorded totals against a timer. Check that test data never enters production. Verify the full report and feedback cannot be read publicly. Test recovery before directing visitors to the site.
- [ ] **Dashboard access.** Configure an isolated GitHub OAuth app on a stable preview origin. Verify only Mystify7777 can read `/owner` and check sign-out, expiry, a different account, missing credentials and private cache headers. Confirm least-privilege database grants using the [runbook](engineering/insights.md). In Explorer and Engineer open **Visitor insights** and try `insights` in Terminal. Check Recruiter hides the command. Verify the public response below and above ten browsers and confirm no feedback, identifiers or individual histories appear.

## Issue reconciliation

GitHub snapshot of [open issues](https://github.com/Mystify7777/Mystify/issues?q=is%3Aissue%20is%3Aopen) and [closed issues](https://github.com/Mystify7777/Mystify/issues?q=is%3Aissue%20is%3Aclosed) on 19 December. 35 open, 59 completed, 25 closed as not planned and two duplicates. This is a triage proposal. No issue state changed.

| Remaining open work outside the checks above | Disposition |
| --- | --- |
| #144, #77, #113 | Update the umbrella after acceptance. Test on a shared Node 24 boundary for #77. #113 has a [dev benchmark](engineering/dev-startup.md) already. Re-measure only for a demonstrated startup problem. |
| #162, #159, #161, #181 | The Trash archive landed in #222. Keep feedback available across modes independently. Review overflow and tooltip accuracy if controls are unreachable or misleading. Defer extra hints and full palette styling. |
| #123, #125, #126, #165 | Keep the catalogue accessible. Build the spatial view over completed #124, then inspection and local history, then expose a working launcher. |
| #145, #200–#203 | Confirm Stories approval before publishing lineage. Audit project coverage before adding more stories and investigations. #205 supplied examples, #201 still needs its audit. Use genuine version-specific images only. |
| #188, #189, #190, #191 | Check existing command coverage first. Defer remaining aliases, discovery commands, simulated deletion and animation preference. |
| #197, #198 | Reconcile competing background counts before generating any more variations. |

Closed scope stays closed. #6, #9 and #10 gave way to #90, #72 and #71. #14–#17, #20–#25 and the #28–#36 blueprints are historical designs, including memory, assistant and diary. Reuse actual app contracts and targeted checks. #128–#130 are explicitly deferred despite #127's shared runtime. #166 and #167 duplicate #163 and #164. The completed #175–#179 compositions, #186–#187 commands and #146 reset should be regression tested. Do not rebuild them from the earlier brief.

## Stop and recovery

Stop promotion for broken contact, leaked data, incorrect claims, inaccessible core paths, unexplained duplicate activity or failed gates. On an incident, turn off insight writes and redeploy or roll back to a compatible known-good Vercel deployment. On the first release with no predecessor, restrict traffic until recovered. An app rollback does not undo data changes. Keep the previous schema readable, restore from a tested backup only if needed, then rerun the checklist.

Platform references for [npm workspaces on Vercel](https://vercel.com/docs/monorepos), [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Postgres integrations](https://vercel.com/docs/postgres) and [rollback](https://vercel.com/docs/deployments/rollback-production-deployment).

## Search and sharing release check

The homepage uses SITE_URL when supplied, otherwise the Vercel production project domain. Use the final HTTPS origin without a path and rebuild after domain changes. A preview deployment remains non-indexable even with SITE_URL set. Leave SITE_URL blank for local work.

- On production, check that the canonical URL, Open Graph URL and sitemap point to the same public origin. Confirm the Open Graph and Twitter image resolves to /share as a 1200 × 630 PNG and that /icon.svg loads.
- Only the homepage belongs in the sitemap. Confirm /owner still requires GitHub authentication and returns noindex, nofollow and noarchive. The API is excluded from crawling.
- Confirm GitHub, LinkedIn and Instagram destinations in each mode. Update shared links in src/data/profile/links.ts.
