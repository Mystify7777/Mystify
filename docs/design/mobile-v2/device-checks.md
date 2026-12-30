# Mobile v2 checks to run on devices

Use the [v2 Preview](https://mystify-git-v2-mystifys-projects.vercel.app/) in Safari on iOS and Chrome or Brave on Android. Record the revision, device, browser, orientation and any surprising behavior. These checks can run alongside development.

## Entry and navigation

- [ ] In a fresh session, compare all three modes. Check the space above the explanation. Only Enter should save your choice. Reload and rotate without seeing the chooser again.
- [ ] Rotate a phone with a notch or gesture bar. Check all four bottom actions and the header with browser controls expanded and collapsed. Repeat with large system text.
- [ ] Open Search and Feedback & privacy. With the software keyboard up, reach the last result or form control. Back should dismiss the keyboard or sheet without losing the underlying page.
- [ ] In tablet split view, resize across the desktop breakpoint with a project open. Check the selected record, scroll position, mode, and desktop minimize, maximize and close controls.
- [ ] With VoiceOver or TalkBack, open More, then Feedback & privacy. Check that focus stays inside the sheet and returns to More after dismissal.
- [ ] On the Preview only, if you have access to its reporting environment, confirm one opted-in visit reaches the dashboard. Disable sharing and verify subsequent actions add no activity. Local tests intercept requests and cannot verify stored totals.

## Project reader

- [ ] Filter Projects for AquaVeda v1. Copy the link, paste it into a different browser, choose a mode if asked and verify the historical version opens. Try the manual copy field if clipboard access is blocked.
- [ ] Zoom a screenshot, pan horizontally, fit it again and advance to the next image. Check captions and actions in landscape. The page should scroll vertically without getting stuck.
- [ ] Open a live project in a new tab, switch apps and return. Back should preserve the catalog filter and selected card. Try again after the browser has suspended the tab.

The [first-time visitor study](first-time-visitors.md) is deferred separately. Device checks do not count as participant results.

## M03 project reader verification

Run the reader browser suite against a production build. The analytics scenario requires the insights UI enabled during both build and test. Use a dummy database address and intercept analytics locally. The test checks the number of project-detail submissions across a phone-to-tablet resize. It does not verify storage or dashboard aggregation.

- The three perspectives use the registry ID in copied links. Chrome checks AquaVeda v1 on direct entry, reload, clipboard denial and landscape rotation. Shared URLs omit unrelated query parameters and fragments.
- The unknown-record test reloads and opens the catalog. A separate integration test checks that an empty project parameter does nothing.
- The catalog tests check a zero-result search, clearing, selection, scroll restoration and focus on return. Filters stay in memory for the mounted catalog.
- Media checks exercise screenshot zoom, fit and the full-size link. Project action tests cover unverified and unavailable destinations. The browser suite simulates a blocked embed with a mouse and a verified external launch on touch.
- Complete the device checks above separately. Visual review with Claude is pending.

## M04 Recruiter (pending)

- [ ] On a small phone, check the identity and side-by-side actions. On a larger phone, open the first project without scrolling. Hide the overview, reload and reopen it.
- [ ] Open the PDF and text résumé with the device reader. Compare Profile and Credentials with the résumé, including SIH wording and graduation year.
- [ ] Follow the evidence links on all four cards. Return to the same place. Check screen reader order and large system text in landscape.
- [ ] With the keyboard open, go offline and submit a test draft. Check the draft and selectable fallback link. On an authorized test inbox, reconnect, retry and confirm one delivery. Use synthetic details only.

## M05 Explorer (pending)

- [ ] Follow AquaVeda v0, v1 and v2 from Home. Compare the repository and deployment status at each stop. Return with system Back and try Continue this trail.
- [ ] Search with the keyboard open. Rotate the phone, select multiple technologies, dismiss without applying and reopen. Confirm applied results, empty-state recovery and Back position.
- [ ] Use the native chapter picker with VoiceOver or TalkBack. Read a long chapter with large text, step both ways, close Journey and reopen it. Check reduced motion and the optional Projects showcase.

## Phone feedback before the launcher revision

- [ ] From a fresh tab, tap a mode card. Check fullscreen where supported, then exit with the corner button. Switching cards should respect that exit. A saved mode should request fullscreen on the first eligible tap.
- [ ] Compare the explanation with all three cards in landscape. In portrait, check the bottom inset and try larger system text.
- [ ] Open Search, More and Switch perspective on the Wi-Fi preview. Dismiss each with Android Back. Try switching modes.
- [ ] In Contact, open the keyboard, move across the fields, scroll to the controls, rotate and dismiss the keyboard. Use sample data only. Wi-Fi builds are for layout checks, not live delivery.
- [ ] In Profile and Projects, enter Immersive and check the first and last chapters, rotation and exit. Open the text résumé, enlarge the text, scroll and close with Back.
