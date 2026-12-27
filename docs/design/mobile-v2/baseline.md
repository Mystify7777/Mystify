# First-visit comparison and mobile baseline

[Tracker #298](https://github.com/Mystify7777/Mystify/issues/298) · [M01 #299](https://github.com/Mystify7777/Mystify/issues/299) · [1.2.0 selector](gateway320.png) · [One-tap alternative](compact-entry.png)

## Entry decision

At revision 410f6ab, the compact comparison became the default below 1024px. The owner reviewed the tested Preview and approved proceeding on 26 December 2026, then approved the M01 entry choice and navigation labels with a request for more space between the three cards and the explanation on 27 December 2026. A card reveals its explanation inline; Enter is the only action that saves a perspective. There is no mobile countdown or fullscreen prompt. Desktop entry stays as it was. Independent first-time visitor observations have not been recorded; this approval is the owner's product decision, not a claim of visitor-study results.

The earlier trial compared the root path's intro and six-second countdown with `/?entry=compact` in separate fresh sessions. Both journeys used the same role selection store and project records. The compact choice skipped fullscreen, startup, timer and perspective animation. These observations below describe that trial; the compact choice is now the default below 1024px, while saved perspectives still take priority. At 1024px and above visitors get the existing entry.

The prototype removed two actions for someone who explicitly chose their perspective. The former automatic path could enter Recruiter without any mode taps if the visitor waited. Independent visitor testing still needs to check whether people discover the three choices and recognize what they open.

| Automated task at 390 × 844 | Current entry | Compact alternative | Completion                                                |
| --------------------------- | ------------: | ------------------: | --------------------------------------------------------- |
| Recruiter                   |        4 taps |              2 taps | First featured case study shows proof                     |
| Explorer                    |        7 taps |              5 taps | Discover → version history → middle record → full lineage |
| Engineer                    |        6 taps |              4 taps | Engine Room → By project → evidence → revision link       |

One controlled local Chrome run per journey at the integrated 1.3.0 build plus this prototype, with fresh storage, touch emulation, reduced motion and no throttling. Counts include explicit perspective selection. Scripted browser timings exclude human reading time and cannot establish which design helps a new visitor. Playwright also exercises the PDF, simulated delivery retry, browser Back, safe version ordering, all three saved modes and the 1024px boundary.

## Return-path regression

A shared project opened from the compact trial initially prompted for fullscreen again when the visitor followed a plain project link. Completing entry now stores the intro flags for the Observatory and the selected mode. The corrected build passed all six combinations of mode and entry variant. The bare project URL opened, reloaded, closed and returned to the saved perspective.

| Journey (scripted, cumulative ms from navigation) | Existing | Compact |
| ------------------------------------------------- | -------: | ------: |
| Recruiter · featured proof                        |     1605 |     444 |
| Recruiter · completed PDF download                |     1734 |     563 |
| Recruiter · Contact name field                    |     1875 |     673 |
| Explorer · version lineage                        |     1562 |     595 |
| Engineer · pinned source                          |     1403 |     501 |

The Recruiter run downloaded the résumé and opened Contact after closing project proof. Neither path sent a message. The earlier run at 052923e timed out on the shared link after the compact Contact task. One rerun lost its loopback server during the PDF check. The table uses the completed isolated rerun. Each time represents one scripted observation, including the 100 ms screenshot delay on compact Recruiter.

### Visitor comparison pending

Recruit first-time visitors with consent. To compare the former entry and the approved compact default, alternate which appears first and use new contexts against the recorded revisions. Ask them to find project proof, get the résumé and find Contact, follow a version, or locate an engineering source. Give a task in plain language and let the visitor choose a path. Record the device, viewport, SHA, entry variant, first action, time to visible proof, unwanted navigation, help and completion. Exclude names, drafts and personal details. Record abandoned journeys alongside successes. Use the same connection and device for both variants. The proposed shared navigation has Home, Projects, Contact / Journey / Engine Room, and More. Test label comprehension with the [three sketches](compare.html) before M02 sign-off.

## Measurements on production 1.2.1

Cold Chrome 159, 390×844 CSS pixels with mobile touch emulation and reduced motion. Five new browser contexts per destination at 100 ms latency, 200,000 bytes/s down, 90,000 bytes/s up, 4× CPU slowdown, cache disabled, DNT and analytics off. The gateway skips the intro, each mode uses a saved perspective. Measurements end 1.8 seconds after the selector or app navigation is visible. Source data attached in [baseline.json](baseline.json).

| Destination | Median largest contentful paint | Median resource transfer | Maximum observed layout shift sum |
| ----------- | ------------------------------: | -----------------------: | --------------------------------: |
| Gateway     |                          2.93 s |                  496 KiB |                           0.00015 |
| Recruiter   |                         12.10 s |                  474 KiB |                                 0 |
| Explorer    |                         12.02 s |                  480 KiB |                                 0 |
| Engineer    |                          2.70 s |                  468 KiB |                            0.0068 |

Nine of the ten Recruiter and Explorer cases exceeded 12 seconds. A separate run recording resource names reached the Recruiter paragraph at 3.37s and Explorer button at 2.86s. That run did not reproduce the long delay. Measure server response, hydration, font loading, main-thread work and the actual LCP candidate together on the next slow run under #288 before attributing a cause. These numbers are lab observations. Field metrics and Lighthouse scores remain to collect. All 20 screens fit the document width.

The first load of each screen ran axe against WCAG 2.0/2.1 A and AA rules. The Recruiter cards triggered four visible label mismatches. [PR #311](https://github.com/Mystify7777/Mystify/pull/311) corrected the reading order. The protected Preview at 41af613 had zero findings for that rule and accepted the target edges in all four rows at 320, 390 and 1366px. Manual assistive technology and hardware remain in #289 and #306.

## Reproduction

Run Node 24, npm ci, npm run build and npm run test:e2e with Playwright Chromium installed. To use local Chrome set CHROME_CHANNEL=chrome. The server binds to loopback and the Contact smoke intercepts submissions. Use a synthetic webhook setting for the local build as in the quality workflow.

For the lab run, use the [measurement script](measure.mjs) with the same browser, one worker and the pinned production release or a local equivalent. Run `node docs/design/mobile-v2/measure.mjs http://127.0.0.1:3412` with the production build served at that address. Save output outside the source tree. Keep failure traces private. Physical phones, screen readers and fresh visitor observations need separate evidence.

## Before starting the shell

- [x] M00 shipped in #297. Companion desktop controls and compact layouts checked.
- [x] #283 summary visibility and suppression checked. #263 addressed by #309. #310 adds CI coverage. #311 fixes the baseline accessibility finding.
- [x] Automate one meaningful path in each mode. Repeat after each shell change.
- [x] Agree on compact entry, countdown, fullscreen and tablet breakpoint after owner Preview review. Default compact entry is below 1024px.
- [ ] Independent first-time visitor findings and navigation label comprehension were deferred by the owner on 27 December 2026. Keep [the study log](first-time-visitors.md) separate from automation; revisit before the full v2 release.
- [ ] Verify physical device journeys and source destinations under #276 and #306 before release.
