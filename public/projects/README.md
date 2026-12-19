# Project media

Screenshots and clips for the Projects Showcase (Explorer's default Projects view, and Recruiter's Immersive view).

Nothing here is required. A missing file shows a labelled "Screenshot pending" frame, and the page works without any media. A file only appears once it is listed in `src/features/projects/project-media.ts`; a test checks every listed file exists, and that every feature screenshot names a real case-study capability.

## Folder layout

```
public/projects/<project-id>/
  hero.webp               main screen
  feature-1.webp          one per capability (up to 3 shown in Explorer)
  feature-2.webp
  feature-3.webp
  demo.mp4  demo.webm     optional clip, same footage in both formats
  demo-poster.webp        first frame of the clip
```

Project IDs: `aquaveda-v2`, `halotask`, `cybershield`, `stocksphere`. For AquaVeda's version strip also supply `aquaveda-v0/hero.webp` and `aquaveda-v1/hero.webp`: each must show that version, not a later one. Other projects (`devlens`, `mystify`, `shopstock`, `sweety`, `good-finds`, `word-wizards`) need nothing for now.

## Screenshots

- Capture at a 1440×900 browser window, device scale 2, then export **1600×1000 WebP**, under 200 KB (quality ~80). Crop to the app: no browser chrome, no taskbar, no cursor. The Showcase draws its own window frame.
- Use demo data only. No real emails, names, tokens, IDs or URLs of real people. Blur anything you can't replace.
- One theme and one window size for the whole set.
- For each feature shot, show **the thing the capability claims**, not a nearby page. The case study already says what each claims:
  - `halotask`: Offline task queue (a pending-changes indicator with the connection off); Changes stay with the account that made them; Durable completion history; Server-authoritative Growth Tree; Personal tasks and shared projects.
  - `cybershield`: TrustScan result (score, verdict, confidence, factors); Scans run in a background worker (a scan in progress, then finished); AI-assisted scam triage.
  - `aquaveda-v2`: Searchable knowledge library (a search with results); Revision-safe publishing; Governance audit trail.
  - `stocksphere`: whatever its case-study capabilities describe.
    Where the exact titles matter (the manifest keys on them), read them in `src/features/projects/case-studies.ts`.
- Write one sentence per shot on what to notice. It becomes the caption.
- Note the date and, if you know it, the version or commit. A screenshot of an older UI is fine if labelled.
- Safe example data for CyberShield: scan a harmless URL such as `https://example.com`, never a real phishing link.

## Clips (optional, at most one per project)

A clip earns its place only where the story is something **happening over time**. Good ones:

- `halotask`: go offline, add or complete two tasks (they show as pending), come back online, watch them sync. 8–10 s.
- `cybershield`: paste a URL, the scan runs, the score and factors appear. 6–8 s.
- `aquaveda-v2`: type a search, results narrow. 5–6 s.
- `stocksphere`: record a stock change and watch the low-stock flag appear, if it has one. Skip it otherwise.

Specs: 1280×800, 30 fps, **5–10 seconds**, no audio, loops cleanly (start and end on a similar state), **MP4 (H.264) and WebM (VP9)**, each **under 2.5 MB**. Export a poster frame (the clearest moment) as `demo-poster.webp`, 1600×1000. No narration, no captions burned in, no cursor trails.

Clips play muted, only while on screen, and only for visitors without reduced motion or a data saver; everyone else sees the poster. This follows the setting live: switching reduced motion on (the Observatory's toggle or the system's) while a clip is playing swaps it for the poster, and switching it off brings the clip back.

## Then

Tell Claude (or add to `project-media.ts` yourself): for each file, its path, alt text (what the screen shows), caption, width and height, the date captured, and for feature shots the exact capability title. The existing entries in that file's comments show the shape.
