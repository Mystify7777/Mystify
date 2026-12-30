# Mobile launcher proposal

This would revise M02 across all three perspectives below 1024px. M05 keeps the current four destinations while the owner evaluates M04. Desktop keeps its dock, window placement and multitasking.

| Request            | Current coverage                                                                                     | Proposed change                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Essential controls | Compact header already has a mode switch and search on Home, with contextual controls inside apps.   | Keep Back, app title and Close inside apps. Move secondary controls to the Hub.                                                           |
| Featured apps      | Recruiter features work. Explorer now leads with a version trail and Discover.                       | Keep those tasks prominent and add a small group of mode-specific app shortcuts.                                                          |
| Three icons        | Current bar has Home, Projects, a mode action and More.                                              | On Home use two labelled app buttons and App Hub. Hide the launcher inside apps.                                                          |
| All apps           | More already exposes tools and preferences.                                                          | Give the Hub a full page, searchable grid and its own history entry. Include every app allowed in this mode and keep utilities reachable. |
| Swipe up           | No gesture required.                                                                                 | Try a short upward drag from a visible Home handle only. Keep tap and keyboard controls. Avoid browser edges, lists and inputs.           |
| Single app         | Compact layout already shows one app at a time. Hidden desktop windows and their limits still exist. | Keep an independent mobile route stack so hidden windows cannot block launches. Preserve desktop state on resize.                         |
| Back and Close     | Back restores prior frames. Close collapses adjacent frames for the same app.                        | Back pops one step. Close returns to the original Home or Hub across apps. Restore focus, query and scroll.                               |

## Proposed shortcuts

- Recruiter — Projects and Contact. Keep the résumé on Home.
- Explorer — Discover and Journey. Keep direct project browsing in Discover and the Hub.
- Engineer — Engine Room and Terminal. Keep evidence accessible without commands.

Use Material-style active indicators, labels and generous targets. These controls launch destinations. Reserve tabs for switching panels within an app. No MUI dependency is needed for this proposal.

## History checks before adoption

Treat the Hub as a destination. Inherit the initial launch destination through nested opens. From Hub → Journey → Projects → detail, Back returns to Projects and Close returns to Hub. Back again returns Home. Direct links default to Home. Dismiss a modal before leaving the app. Test browser Forward after Close, repeated launches, unsent drafts, reload, mode changes, resizing and desktop window limits. Never traverse into a different site on Close.

## Explorer implementation notes

The [story work](https://github.com/Mystify7777/Mystify/issues/200) and [cross-links](https://github.com/Mystify7777/Mystify/issues/202) inform [M05](https://github.com/Mystify7777/Mystify/issues/303). Claude sketches reviewed via Sky covered history, trail layout, technology selection and Journey controls. We used registry summaries, a session-only stop, exact technology tags and native chapter selection. The Journey sketch confused resuming a chapter with the résumé download. The app keeps chapter position through its existing view state.
