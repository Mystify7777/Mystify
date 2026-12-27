# Motion in the Observatory

The rule: **the visitor should not consciously notice it.** Motion is atmosphere or feedback, never a request for attention, and it never implies that something is happening that is not. This is the working reference for #131; it follows the current brief's Motion and theme direction. Revised 15 December 2026 to cover all three modes.

## Three kinds of motion

| Kind            | Purpose                           | Speed                            | Examples                             |
| --------------- | --------------------------------- | -------------------------------- | ------------------------------------ |
| **Interaction** | Confirm what the visitor just did | `--motion-calm` 180 ms, ease-out | hover, focus, press, window controls |
| **Arrival**     | Something appears or leaves       | `--motion-settle` 360 ms         | windows, mode entrances, the intro   |
| **Ambient**     | The place goes on existing        | seconds, not milliseconds        | drifting stardust                    |

Everything else stays still. Ambient motion must pass four checks: it animates only opacity or transform, it can be stopped (reduced motion, a hidden tab), it carries no text or data, and it can be ignored without missing anything.

## Tokens (`globals.css`)

`--motion-calm` 180 ms (matches Tailwind's `duration-observatory`), `--motion-settle` 360 ms. The easing is the one existing curve, `cubic-bezier(0, 0, 0.2, 1)`.

## Stardust

`components/shell/stardust.tsx` draws specks on one canvas behind each mode; `stardust-field.ts` holds the settings. They depict no project or activity. It replaced the breathing lines of #131, which were too faint to notice.

| Mode      | Accent | Specks (desktop / phone) | Movement                  | Shooting stars |
| --------- | ------ | ------------------------ | ------------------------- | -------------- |
| Recruiter | amber  | 55 / 22                  | slowest, wandering upward | no             |
| Engineer  | cyan   | 65 / 26                  | one straight direction    | yes            |
| Explorer  | violet | 90 / 35                  | fastest, wandering upward | yes            |

- **Depth:** three layers drift at different speeds, and a mouse shifts the nearer ones by a few pixels.
- **Shooting stars:** the first after 8 to 12 seconds, then every 25 to 40, in the upper corners.
- **Idle:** after 30 seconds without input the dust brightens, and settles at the next one.
- **Stopping:** reduced motion (system or app setting) shows a still sky; a hidden tab draws nothing.
- **Repeatable:** positions are seeded, so constellations could later join chosen stars.

## Audit of what already existed

- Interaction transitions are consistent already (35 `transition` uses, nearly all the shared 180 ms token).
- Arrivals: the shell's content fade (180 ms), window open/close, the Observatory intro, and the three mode entrances.
- **Status pulse dots** (`status-bar-controls.tsx`, `status-strip.tsx`) and the readout pulse in `context-readout.tsx` use Tailwind's `animate-pulse` (2 s), all in step. The recovered design asks for out-of-sync breathing. That belongs to **#98**, which owns those files; give each dot its own cycle and delay.
- `@keyframes observatory-circle-rest` in `globals.css` is not referenced anywhere in `src`.

## Hand-offs

- **#125 (Index):** not built, so nothing here yet. Historical references to prefer over literal copying: nodes outward from the Core about 40 ms per layer, lines after their nodes by about 80 ms with a draw of about 200 ms, node feedback 150–200 ms. Engineer data-flow particles should appear only if they are drawn from real relationships; a particle on a decorative line would imply activity that does not exist.
- **#130 (entities):** untouched. Reactions and traces are its own lifecycle.
- **#94 (responsive):** the phone counts above is the starting point; review on real devices is still open.

## Profile and Projects windows

Per-mode motion lives in `src/components/motion/`: CSS in `motion.css`, tempo in `motion-presets.ts`. Recruiter is calm, Explorer floaty, Engineer snappy and stepped. This is arrival and interaction motion only; nothing here loops.

- CSS rules apply only when neither reduced-motion setting is on. JavaScript motion checks `useMotionAllowed()`.
- Lines are drawn only between recorded version neighbours.
- Scroll effects read the window's own scroller, not the page.
- Phone-specific treatment is left to the mobile redesign.

The Projects showcase uses `StageStory` when motion is allowed and the screen is at least 640px wide: chapters hold still, the one leaving recedes left and the next is led in from the right. Otherwise it is the scrolling `ScrollStory`.

Recruiter's Immersive Profile uses the same stage with `variant="depth"`: forward travel instead of sideways, and a ring added per chapter for widening scope. The Explorer Journey app keeps the scrolling story.
