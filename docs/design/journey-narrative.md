# Design note: the Journey (scroll narrative)

**Status:** second draft, revised after review. For the owner to confirm. Nothing here is approved canon.

The Journey is an Explorer app (`src/features/journey`) that tells how the scope of the work widened, as a cinematic scroll story. It adds no content of its own: every statement is read from the Profile view (`buildProfileView`) and keeps **its own source**, so it cannot drift from the Profile.

## Source precedence

The wording comes from the Profile content (`src/data/profile`), which was written from Master Context v2. The **current product brief takes precedence** over that older document wherever they differ. The brief keeps Category Integrity as a candidate, not a validated pattern, and so does the Journey. The claims below are therefore not assumed approved just because they came from the older note.

## What it says, and where each line comes from

Each line carries its own source in the Profile data and is shown beside the line (small, under it). A chapter never lends one source to words it does not support.

| Chapter               | Says                                                                                           | Source of each line                                           |
| --------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| The identity          | Category Integrity, as a **candidate**, and what it is not                                     | The identity and its distinction, each with its own reference |
| 1 · Application level | Trust decisions, CyberShield, its lesson                                                       | The scope step; the lesson (own reference)                    |
| 2 · Product level     | User experience under failure, HaloTask Pro, its lesson                                        | As above                                                      |
| 3 · Business level    | Ownership and tenancy, StockSphere, its lesson                                                 | As above                                                      |
| 4 · Community level   | Coordinated civic action, AquaVeda v0 → v1 → v2, its lesson                                    | Scope step; lesson; each version's summary from the registry  |
| 5 · Engineering level | Developer understanding, DevLens, its lesson                                                   | As above                                                      |
| 6 · Knowledge level   | Truth before presentation, Mystify                                                             | The scope step                                                |
| Where the work is now | The thread again (the identity's own words), the candidate pattern, what is Active and Planned | Each item's own reference                                     |

## Please confirm

1. **Order and name.** The chapters follow your scope progression, which is by **abstraction, not time**. The story says so itself, at the start (see 5). If you want a true timeline, send dated milestones (date, one line, source).
2. **Each interpretation.** Please confirm these still describe the work, or tell me what to change at the source (`src/data/profile/data.ts`):

   | Claim                                        | Check                                        |
   | -------------------------------------------- | -------------------------------------------- |
   | Trust decisions (CyberShield)                | Does the lesson say what you learned?        |
   | User experience under failure (HaloTask Pro) | Does it reflect your actual decisions?       |
   | Ownership and tenancy (StockSphere)          | Is that StockSphere's scope?                 |
   | Coordinated civic action (AquaVeda)          | Does AquaVeda support this framing?          |
   | Developer understanding (DevLens)            | Is DevLens the right example for this level? |
   | Truth before presentation (Mystify)          | Is that a distinct knowledge-level concern?  |

3. **Dates.** Only Hacktoberfest (since 2023) and graduation (2026) are dated in the repo. Neither fits the progression, so neither is in the story.
4. **Missing chapters.** Anything not in the Profile (hackathons, education) needs a source line in `src/data/profile` first.
5. **Framing copy (proposed, please approve).** Two lines of page copy open the story, so "Journey" is not read as a timeline. They are page copy, not claims about the work, and live in `JOURNEY_FRAMING`:
   - "An exploration of how my engineering work expanded in scope, from individual application decisions to broader systems and engineering principles."
   - "This is a progression of engineering concerns, not a chronological timeline."
6. **The ending.** The last chapter returns to the thread through the chapters (the identity's own distinction, still marked as a candidate), keeps the candidate pattern and the active and planned lists as supporting information, and offers places to go: the projects, Discover and the Profile. Category Integrity is not promoted to a confirmed pattern.

## How it behaves

- **Explorer** gets the full cinematic version as the Journey app (violet), and its Profile has an "Open the Journey" button.
- **Recruiter** keeps the concise, scannable Profile by default and has an **Immersive** button in the header. It turns _this window_ into the same story (amber, calmer, with fewer stars and a softer glow). The visitor stays in Recruiter: no mode change, no new window. "Back to profile" or Escape returns to the page with focus back on the button, and a mode change always starts on the page. This follows the brief's recommended default for the Profile Immersive option (keep it local to Profile) and the decision in #184.
- **Engineer** is unchanged for now; diagrams there come later and only where they help with evidence.
- **Tracking.** The current chapter is the one nearest the middle of the scroll area, measured in pixels from the area itself, so it does not depend on how a browser resolves percentage margins. A counter ("03 / 08") sits beside the chapter dots.
- **Navigation.** The dots scroll the story itself and never the page or window around it. Each project chapter has an "Explore <project>" button, one per AquaVeda version, that opens the project through the shell's own command, so there is no second project page. A button appears only if the shell can open that target.
- **Motion.** Scrolling is never hijacked, and motion is only a layer. Without scroll-driven animation support, or with reduced motion from either control (the system setting or the motion toggle), the chapters read as a still page: stars, reveal and the glow's fade are all off, and the dots jump instead of gliding.
- Each chapter takes its own tint from the hue it sets on itself.

## Where things live

- `src/components/story/`: the reusable `ScrollStory` (backdrop, chapters, index, progress). Any ordered story can use it.
- `src/features/journey/`: `journey-model.ts` (builds chapters from the Profile view, tested), the chapter view, the app and its registration.
- `src/features/journey/journey-story.tsx`: the chapters in a story, shared by both hosts (tone and height are the only differences).
- `src/features/profile/profile-app.tsx`: Recruiter's in-window Immersive view. `journey-link.tsx`: Explorer's "Open the Journey" button.
- `buildProfileView({ withProvenance: true })`: how the Journey gets sources without taking on the evidence lens's other rules.
- Styles: the "Scroll stories" block in `src/app/globals.css`.

## Not done

Photographs or illustrations (the atmosphere is CSS only, so no assets are needed), an Engineer evidence diagram, and a dated layer, which waits on your milestones.
