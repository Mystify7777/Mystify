# Motion in the Observatory

The rule: **the visitor should not consciously notice it.** Motion is atmosphere or feedback, never a request for attention, and it never implies that something is happening that is not. This is the working reference for #131; it follows the current brief's Motion and theme direction. Revised 15 December 2026 to cover all three modes.

## Three kinds of motion

| Kind            | Purpose                           | Speed                            | Examples                             |
| --------------- | --------------------------------- | -------------------------------- | ------------------------------------ |
| **Interaction** | Confirm what the visitor just did | `--motion-calm` 180 ms, ease-out | hover, focus, press, window controls |
| **Arrival**     | Something appears or leaves       | `--motion-settle` 360 ms         | windows, mode entrances, the intro   |
| **Ambient**     | The place goes on existing        | seconds, not milliseconds        | breathing lines, idle drift          |

Everything else stays still. Ambient motion must pass four checks: it animates only opacity or transform, it can be stopped (reduced motion, a hidden tab), it carries no text or data, and it can be ignored without missing anything.

## Tokens (`globals.css`)

`--motion-calm` 180 ms (matches Tailwind's `duration-observatory`), `--motion-settle` 360 ms, `--motion-breath` 5 s, `--motion-drift` 60 s, `--motion-return` 1.6 s. The easing is the one existing curve, `cubic-bezier(0, 0, 0.2, 1)`.

## Per mode

One component draws all three (`AmbientGeometry`, over one shared stylesheet). The mode only changes how strongly the lines are felt. Intensity runs quietest first: Recruiter, Engineer, Explorer.

| Mode      | Accent | Lines at their brightest | Breathing                                            | Idle drift | Why                                                                                               |
| --------- | ------ | ------------------------ | ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| Recruiter | amber  | 9%                       | smallest swing (down to 80%), slowest (×1.4)         | no         | The clearest perspective; the lines are barely there                                              |
| Engineer  | cyan   | 14%                      | restrained swing (down to 60%), slightly slow (×1.2) | no         | Precise and operational; no particles or "data flow", which would imply activity that is not real |
| Explorer  | violet | 20%                      | widest swing (down to 35%), base pace                | yes        | More atmospheric and observant                                                                    |

The values live in `.ambient-geometry[data-mode="…"]` in `globals.css`, and `src/app/ambient-css.test.ts` keeps the ordering and Explorer's shipped intensity from drifting.

## What #131 added

- **Breathing, in every mode:** three SVG layers behind the content, each on its own 4.5–6.5 s cycle and phase (stretched by the mode's pace), so they never pulse together. They depict no project or relationship, carry no text, and take no pointer input.
- **Idle drift, Explorer only:** after 5 minutes with no pointer, key, wheel, touch or scroll, the field moves 2.5 px by 2 px over 60 s, once. At the next interaction it eases back over 1.6 s. Nothing else changes: no content, focus or state. The other modes do not drift, and their component does not listen for activity at all.
- **Pause:** breathing pauses while the tab is hidden.
- **Reduced motion:** the lines stay, perfectly still. Both the system setting and the app's own (`html[data-motion="reduced"]`) are honoured.
- **Phones:** two layers instead of three, and no drift.
- **Cost:** CSS only, opacity and transform, three small layers; no JavaScript runs per frame. In Explorer a passive listener set records a timestamp; the other modes run no script at all.

`src/app/ambient-css.test.ts` guards the stylesheet side of those rules.

## Audit of what already existed

- Interaction transitions are consistent already (35 `transition` uses, nearly all the shared 180 ms token).
- Arrivals: the shell's content fade (180 ms), window open/close, the Observatory intro, and the three mode entrances.
- **Status pulse dots** (`status-bar-controls.tsx`, `status-strip.tsx`) and the readout pulse in `context-readout.tsx` use Tailwind's `animate-pulse` (2 s), all in step. The recovered design asks for out-of-sync breathing. That belongs to **#98**, which owns those files; the shared pattern is `animation: ambient-breathe` with a per-element `--breath` and `--breath-delay`, as used here.
- `@keyframes observatory-circle-rest` in `globals.css` is not referenced anywhere in `src`.

## Hand-offs

- **#125 (Index):** not built, so nothing here yet. Historical references to prefer over literal copying: nodes outward from the Core about 40 ms per layer, lines after their nodes by about 80 ms with a draw of about 200 ms, node feedback 150–200 ms. Connection lines can reuse `ambient-breathe` and the per-mode intensity variables. Engineer data-flow particles should appear only if they are drawn from real relationships; a particle on a decorative line would imply activity that does not exist.
- **#130 (entities):** untouched. Reactions and traces are its own lifecycle.
- **#94 (responsive):** mobile treatment above is the starting point; review on real devices is still open.

## Profile and Projects windows

Per-mode motion lives in `src/components/motion/`: CSS in `motion.css`, tempo in `motion-presets.ts`. Recruiter is calm, Explorer floaty, Engineer snappy and stepped. This is arrival and interaction motion only; nothing here loops.

- CSS rules apply only when neither reduced-motion setting is on. JavaScript motion checks `useMotionAllowed()`.
- Lines are drawn only between recorded version neighbours.
- Scroll effects read the window's own scroller, not the page.
- Phone-specific treatment is left to the mobile redesign.

The Projects showcase uses `StageStory` when motion is allowed and the screen is at least 640px wide: chapters hold still, the one leaving recedes left and the next is led in from the right. Otherwise it is the scrolling `ScrollStory`.

Recruiter's Immersive Profile uses the same stage with `variant="depth"`: forward travel instead of sideways, and a ring added per chapter for widening scope. The Explorer Journey app keeps the scrolling story.
