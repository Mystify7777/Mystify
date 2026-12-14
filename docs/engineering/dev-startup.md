# Local dev startup (issue #113)

Development cold-start timings for the root route, what was measured, and what
was changed. These are `next dev` numbers. They say nothing about production
performance.

## How to measure

```bash
scripts/dev-startup-bench.sh 5
```

Each run deletes `.next`, starts `next dev`, requests `/` once, and prints the
three numbers Next.js reports: server readiness, first compilation of `/`
(with module count), and first `GET /` response. Compare runs from the same
machine only. The numbers below come from a 2-core cloud sandbox, Next.js
15.5, webpack dev server, so they are slower than the issue's local run and
must not be compared against it.

## Baseline and result

Five cold runs each, on master `4a18b3f`, same machine and command.

| Metric               | Before (runs)                 | Before mean | After (runs)                   | After mean |
| -------------------- | ----------------------------- | ----------- | ------------------------------ | ---------- |
| Server ready         | 2.2, 1.16, 1.16, 1.32, 1.20 s | 1.41 s      | 1.18, 1.31, 1.25, 1.41, 1.22 s | 1.27 s     |
| First compile of `/` | 9.1, 7.4, 7.1, 7.1, 7.4 s     | 7.62 s      | 7.2, 7.2, 7.2, 7.0, 6.8 s      | 7.08 s     |
| First `GET /`        | 10.7, 8.0, 8.0, 8.1, 8.5 s    | 8.64 s      | 7.6, 7.6, 7.7, 7.5, 7.3 s      | 7.55 s     |
| Modules compiled     | 1614                          |             | 1430                           |            |

The first "before" run is a slow outlier (cold filesystem cache). Without it
the means are 7.25 s compile and 8.14 s first response before, against 7.08 s
and 7.55 s after: roughly 0.6 s (7%) on the first response and 184 fewer
modules (11%). Every "after" first response was faster than every "before" one.
Readiness is about 1.2 s either way; the time is spent compiling `/`.

## What changed

`next.config.ts` adds `experimental.optimizePackageImports: ["framer-motion"]`.
Next rewrites barrel imports from that package to the individual modules the
code actually uses, so fewer modules are compiled in development.

Production output is unchanged: `/` is 126 kB route / 229 kB first load JS
with and without the setting.

## What was checked and not changed

Measured on an earlier master snapshot (about 1612 modules), same machine.

- **Floor.** An empty page compiles about 549 modules in about 3.9 s. The
  framework alone accounts for roughly 60% of the compile time.
- **framer-motion** is the largest single contributor: about +800 modules and
  +1 s over the floor. This is why it is the one package optimised.
- **Application code is small.** The app source is 132 files, about 18.6k
  lines. Removing all six registry apps from the graph saved only about 100
  modules and 0.5 s, so deferring them would not pay for the added indirection.
- **`next/dynamic` does not help in dev.** Webpack compiles async chunks in the
  same compilation, so lazy-loading mode surfaces or apps did not shorten the
  first compile.
- **`--turbopack`** gave about the same first response (6.7 to 7.4 s), so it
  was not adopted.
- **Warm restart** (keeping `.next`) was about the same as a cold start.
- **`framer-motion/m` entry** saved about 236 modules but no measurable time.

## Possible follow-up (not done)

In production the root route ships its whole graph eagerly (126 kB route JS).
Deferring mode surfaces and apps could reduce that. It is a runtime question,
separate from this dev-loop issue, and would need its own measurements.
