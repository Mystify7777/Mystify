# Hosted release checks

The first Preview is `https://mystify-lls273sq8-mystifys-projects.vercel.app`, built from master `197af9a`. Its Vercel deployment ID is `dpl_AbngYiwsaKAvXDUX7R7C9ztKuuxz`.

## Verified

- Local regression suite passed 1,975 tests across 147 files.
- Hosted recruiter, explorer and engineer layouts at 320, 390, 568, 768 and 1366 pixels had no page-wide horizontal overflow or broken image elements.
- Opened and closed Profile, Projects, Lab, Credentials, Assistant, Trash and Terminal in each mode. Also opened Discover and Journey in Explorer and Engine Room in Engineer.
- Feedback and privacy opened, usage sharing was off by default, and the command palette opened in all three modes.
- Analytics, feedback and contact accepted valid synthetic submissions. Duplicate IDs resulted in one database record each. Invalid payloads were rejected. Analytics and feedback rejected foreign origins, and analytics rejected DNT requests. Feedback throttling returned 429. Synthetic rows were removed from Preview afterward.
- Resume, icon, sitemap, robots and share image returned successfully. Share image measured 1200 by 630. Preview is noindex with all crawling disallowed.
- Public summary returned an empty aggregate for an empty dataset. Anonymous owner CSV returned 401. Preview OAuth is unconfigured and the session route returns 503. Production OAuth requires a check on the production origin after deployment.
- All temporary Vercel automation credentials were revoked after each successful or failed test run.

## Release changes

Daily Vercel retention runs at 04:00 UTC with a dedicated database role that can execute only the fixed retention function. It cannot directly read or delete visitor tables. Migration 005 removes activity older than 30 days and feedback and contact older than 90 days. Vercel schedules run on Production. The endpoint requires CRON_SECRET and fails closed without configuration.

The Quality workflow now runs for prod pushes and PRs targeting prod.

## Remaining validation and later releases

Verify live owner OAuth, populated dashboard and inbox controls on the production origin. Full cross-browser, physical touch device, detailed visual contrast and every external project destination remain follow-ups. The smoke tests above cover the sampled paths and do not establish complete visual or functional coverage.

The first Git API deployment was classified as Production when the target was omitted. It was canceled before alias assignment. Production returned DEPLOYMENT_NOT_FOUND during Preview testing. Subsequent deployments use explicit environments.
