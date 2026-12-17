# Journey

An Explorer app that tells how the scope of the work widened, as a scroll story.

- `journey-model.ts` builds the chapters from the Profile view (with sources on). Every statement keeps its own source. It composes nothing, adds no dates, and returns fewer chapters, never an error, from an incomplete Profile (tests enforce all of it).
- `journey-chapter.tsx` lays out one chapter, with each statement's source beside it and actions that open the canonical project pages through the shell's commands.
- `journey-story.tsx` feeds the chapters to `ScrollStory` (`src/components/story`). It has two hosts: `journey-app.tsx` (the Explorer app, violet) and the Profile window's Immersive view for Recruiter (`src/features/profile/profile-app.tsx`, amber).
- `app.ts` registers the app (Explorer only).

To change what the story says, change the Profile source (`src/data/profile/data.ts`) and the registry, not this folder. The only page copy here is `JOURNEY_FRAMING`. See `docs/design/journey-narrative.md` for each chapter's sources and what still needs the owner's confirmation.
