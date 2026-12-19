# Operating visitor insights

The Next.js application at the repository root and the private `@mystify/insights` npm workspace share a lockfile and build. The app owns the shell and the POST handlers. The workspace owns validation, PostgreSQL persistence, schema and reports. Portfolio facts remain in the typed registry. There is no public endpoint for reading reports or submissions.

## Local start

Use Node 24 with npm. Run `npm ci` from the root. Without configuration the app still runs, the extra controls are hidden and both POST routes return 503. To use the local database put the following lines in the ignored `.env.local`. Preserve existing contact settings.

```dotenv
INSIGHTS_ENABLED=true
INSIGHTS_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres
INSIGHTS_ADMIN_URL=postgresql://postgres@127.0.0.1:55432/postgres
```

1. Run `npm run db:local` in one terminal. Leave it running while using the app. This starts [PGlite](https://pglite.dev/docs/pglite-socket) on loopback only, storing local records in ignored `.cache/insights`. Use synthetic data in development. The local socket does not require credentials.
2. In another terminal run `npm run db:migrate` and then `npm run dev`. For a release rehearsal, run `npm run build` and `npm start` instead. The build embeds only a boolean controlling the UI. Rebuild after changing enablement. Each API also checks runtime configuration.
3. Enter any mode. Open **Feedback & privacy**, submit a test note without sharing statistics and verify it with `npm run db:feedback`. Enable statistics, close the dialog, browse, change modes and inspect a project. After 15 seconds run `npm run db:report`. Turn statistics back off. Verify the totals stop increasing. Stop the app and database with Ctrl+C.
4. For a failure test stop the database first. A feedback attempt must keep its draft and show failure. Restart the database, then retry without editing. Only one copy of that submission should exist. Contact delivery uses a separate webhook under #73.

## How to read the report

The report covers the last 30 days of accepted samples. Dimensions are sorted by **total active seconds** within each group. The first mode is the one with the most observed time. Compare average seconds per participating visit to distinguish popularity from depth. Recruiter is the default, so raw totals alone cannot establish preference.

| Field | Meaning |
| --- | --- |
| Visits | A sequence of samples from one browser. A gap of at least 30 minutes between server receipts starts a new visit. Reloads and tab changes reuse the browser ID. |
| Unique browsers | Distinct opted-in random IDs in the selected group. Clearing storage, changing devices or opting in again creates a new ID. Several people can share a browser. |
| Active seconds | Sum of measured foreground time after entry and consent. Pauses on blur, hidden tab, feedback dialog and after 60 seconds without input. The clock resumes on input or focus. |
| Average | Active seconds divided by distinct visits with time in that group. A single visit can contribute to several groups. Never sum the group visit counts. |
| Share | Percent of all measured time. Mode and surface are separate views of the same time. Projects are a subset. |
| Surface and project | Active shell window, palette or desktop. Project IDs are attached only to a known shared detail or live window. No keystrokes, URLs, cursor paths, inspection inside embeds or private form data. |

Example from the database test: one browser spends 10 seconds in Recruiter, 5 in Explorer and returns an hour later for 15 more in Explorer. A second browser spends 30 seconds in Explorer. Expect 3 visits, 2 browsers, 60 total seconds, 20 per visit and 50 in Explorer.

This is a sample of consenting visitors. Very short visits, rejected requests, suspended tabs, iframe focus and failed final sends can undercount. Public clients can submit synthetic data. Use these figures to improve navigation, never as verified headcounts or evidence of delivered business outcomes.

## Data boundaries

- The browser creates `observatory.analytics` only on opt-in. An ID lasts up to 90 days. Do Not Track, Global Privacy Control or unavailable storage suppress measurement. Opt-out or Reset removes the local ID. Neither removes previously submitted records.
- `POST /api/analytics` receives an event ID, browser ID, mode, allowed surface, optional registry project ID and 1–30,000 active milliseconds. Samples flush every 15 seconds and at relevant transitions. Duplicate event IDs are ignored. Requests omit cookies.
- `POST /api/feedback` accepts a submission ID, mode, category and 1–1,500 characters. It saves plain text independently of analytics. The UI only confirms a successful database response. An unchanged retry reuses the ID. `npm run db:feedback` prints the latest 50 in JSON. Treat all entries as untrusted private text.
- Both routes require JSON, bound actual bytes and reject mismatched browser origins. Limits are 120 analytics calls per minute and five feedback attempts per ten minutes, per address per warm instance. Address handling follows the contact proxy configuration. IPs are not written to insights tables. Review provider logs separately. Set upstream abuse limits before public launch.

## Preview and production handoff

1. Provision separate databases for development, preview and production. Use a managed Postgres endpoint with provider-required TLS and pooling. Keep preview test traffic isolated. Never point local tooling at production by default.
2. Set `INSIGHTS_ADMIN_URL` in a trusted operator shell only. Check the host and intended database before running commands. Apply the repeatable `001-foundation.sql` via `npm run db:migrate` from the release commit. Do not migrate in a build or request handler. Add subsequent migrations explicitly and keep changes backward compatible.
3. Provision a separate runtime role with only schema usage and insert access to the two tables. For an existing role named `observatory_writer` use the grants below. Confirm writes succeed and reads fail using that role. Set only its pooled connection as `INSIGHTS_DATABASE_URL` on Vercel. Enable `INSIGHTS_ENABLED=true` at build and runtime for accepted environments. Keep operator credentials out of Vercel. Use independent webhook destinations for contact tests and production.
4. Schedule `npm run db:prune` daily from a trusted runner before launch. The command deletes activity older than 30 days and feedback older than 90 days. It has no effect until invoked. Monitor success and align backup retention and the visitor notice with the approved policy. No live schedule or managed database is configured by this change.
5. Run the [release checklist](../deployment-roadmap.md) on preview and again after promotion. Verify a broken database cannot prevent opening the portfolio. To stop collection disable the flag and redeploy. The CLI reads the environment first, then `.env.local`. Reports and pruning use the operator connection exclusively.

```sql
GRANT USAGE ON SCHEMA insights TO observatory_writer;
GRANT INSERT ON insights.activity, insights.feedback TO observatory_writer;
```
