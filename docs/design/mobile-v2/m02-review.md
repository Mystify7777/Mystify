# M02 compact shell review

Five Claude reviews covered the navigation layout, accessibility, bottom bar patch, Search and More, and browser history. The proposed diffs needed integration work. The bottom bar proposal left Back on Home, omitted tools and retained desktop window limits. The implementation uses the existing application registry and keeps desktop controls at 1024px and above.

- Home and Projects stay in place. Contact, Journey or Engine Room follows the active perspective. More exposes secondary applications and tools.
- Safe area padding and a persistent bar keep navigation available. Check label legibility separately from document overflow at increased text sizes.
- Search, More and the perspective picker share a sheet history hook. A selected action runs after returning to the underlying destination. Browser history stores a sheet identifier without search text.
- Verify keyboard focus, Back and Forward, shared links, landscape and resizing across 1024px in the browser suite. Physical device checks and the [deferred visitor study](first-time-visitors.md) need separate evidence.
