# First-visit comparison and mobile baseline

[Tracker #298](https://github.com/Mystify7777/Mystify/issues/298) · [M01 #299](https://github.com/Mystify7777/Mystify/issues/299) · [1.2.0 selector](gateway320.png) · [One-tap alternative](compact-entry.png)

## Entry decision

On a compact Preview, open the root path in a fresh visitor session for the existing intro and six-second countdown. In a second fresh session open the same Preview with `/?entry=compact`. Both journeys use the same role selection store and project records. The compact choice skips fullscreen, startup, timer and perspective animation. The saved perspective still takes priority. The prototype reads the width once on arrival to avoid switching controls mid-tap. At 1024px and above visitors get the existing entry. Leave desktop entry, privacy preferences and the default URL intact.

The prototype removes two actions for someone who explicitly chooses their perspective. The automatic path can enter Recruiter without any mode taps if the visitor waits. Test whether people discover the three choices and recognize what they open before changing the default.

| Automated task at 390 × 844 | Current entry | Compact alternative | Completion                                                |
| --------------------------- | ------------: | ------------------: | --------------------------------------------------------- |
| Recruiter                   |        4 taps |              2 taps | First featured case study shows proof                     |
| Explorer                    |        7 taps |              5 taps | Discover → version history → middle record → full lineage |
| Engineer                    |        6 taps |              4 taps | Engine Room → By project → evidence → revision link       |

One controlled local Chrome run per journey at the integrated 1.3.0 build plus this prototype, with fresh storage, touch emulation, reduced motion and no throttling. Counts include explicit perspective selection. Scripted browser timings exclude human reading time and cannot establish which design helps a new visitor. Playwright also exercises the PDF, simulated delivery retry, browser Back, safe version ordering, all three saved modes and the 1024px boundary.

## Return-path regression

A shared project opened from the compact trial initially prompted for fullscreen again when the visitor followed a plain project link. Completing entry now stores the intro flags for the Observatory and the selected mode. The corrected build passed all six combinations of mode and entry variant. The bare project URL opened, reloaded, closed and returned to the saved perspective.

| Journey (scripted, cumulative ms from navigation) | Existing | Compact |
| --- | ---: | ---: |
| Recruiter · featured proof | 1605 | 444 |
| Recruiter · completed PDF download | 1734 | 563 |
| Recruiter · Contact name field | 1875 | 673 |
| Explorer · version lineage | 1562 | 595 |
| Engineer · pinned source | 1403 | 501 |

The Recruiter run downloaded the résumé and opened Contact after closing project proof. Neither path sent a message. The earlier run at 052923e timed out on the shared link after the compact Contact task. One rerun lost its loopback server during the PDF check. The table uses the completed isolated rerun. Each time represents one scripted observation, including the 100 ms screenshot delay on compact Recruiter.

### Visitor comparison pending

Recruit first-time visitors with consent. Alternate which entry appears first and use new contexts. Ask them to find project proof, get the résumé and find Contact, follow a version, or locate an engineering source. Give a task in plain language and let the visitor choose a path. Record the device, viewport, SHA, entry variant, first action, time to visible proof, unwanted navigation, help and completion. Exclude names, drafts and personal details. Record abandoned journeys alongside successes. Use the same connection and device for both variants. Hold the default decision until the results and owner review are on #299. The proposed shared navigation has Home, Projects, Contact / Journey / Engine Room, and More. Test label comprehension with the [three sketches](compare.html) before M02.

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
- [ ] Record fresh visitor findings and agree on automatic entry and navigation. Continue to expose the variant only through the Preview opt-in until reviewed.
- [ ] Verify physical device journeys and source destinations under #276 and #306 before release.
