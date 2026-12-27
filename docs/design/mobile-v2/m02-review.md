# M02 compact shell review

Five Claude reviews covered the navigation layout, accessibility, bottom bar patch, Search and More, and browser history. The proposed diffs needed integration work. The bottom bar proposal left Back on Home, omitted tools and retained desktop window limits. The implementation uses the existing application registry and keeps desktop controls at 1024px and above.

- Home and Projects stay in place. Contact, Journey or Engine Room follows the active perspective. More exposes secondary applications and tools.
- Safe area padding and a persistent bar keep navigation available. Check label legibility separately from document overflow at increased text sizes.
- Search, More and the perspective picker share a sheet history hook. A selected action runs after returning to the underlying destination. Browser history stores a sheet identifier without search text.
- Verify keyboard focus, Back and Forward, shared links, landscape and resizing across 1024px in the browser suite. Physical device checks and the [deferred visitor study](first-time-visitors.md) need separate evidence.

## Browser verification after #321

The local production build passed all 22 Chrome scenarios with the insights UI enabled and a dummy database address. The privacy scenario intercepted API calls and verified that an opted-out visitor sent no analytics requests. Browser Back dismissed Feedback & privacy and restored focus to More. The mode-switch scenario went from Engineer to Explorer and back to Engineer, checked exactly four navigation buttons after each switch, then returned to the preceding document with one Back from Home.

The privacy scenario requires INSIGHTS_ENABLED=true and an INSIGHTS_DATABASE_URL at build and test time. It exercises the interface without a live database. Real device safe areas, the on-screen keyboard and opted-in analytics still need separate verification.
