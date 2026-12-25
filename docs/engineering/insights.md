# Operating visitor insights

The Next.js application at the repository root and the private `@mystify/insights` npm workspace share a lockfile and build. The app owns the shell and the POST handlers. The workspace owns validation, PostgreSQL persistence, schema and reports. Portfolio facts remain in the typed registry. Only a limited aggregate summary is public. The full report and feedback require owner access.

## Local start

Use Node 24 with npm. Run `npm ci` from the root. Without configuration the app still runs, the extra controls are hidden and both POST routes return 503. To use the local database put the following lines in the ignored `.env.local`. Preserve existing contact settings.

```dotenv
INSIGHTS_ENABLED=true
INSIGHTS_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres
INSIGHTS_ADMIN_URL=postgresql://postgres@127.0.0.1:55432/postgres
INSIGHTS_READER_URL=postgresql://postgres@127.0.0.1:55432/postgres
INSIGHTS_SUMMARY_URL=postgresql://postgres@127.0.0.1:55432/postgres
```

1. Run `npm run db:local` in one terminal. Leave it running while using the app. This starts [PGlite](https://pglite.dev/docs/pglite-socket) on loopback only, storing local records in ignored `.cache/insights`. Use synthetic data in development. The local socket does not require credentials.
2. In another terminal run `npm run db:migrate` and then `npm run dev`. For a release rehearsal, run `npm run build` and `npm start` instead. The build embeds only boolean flags controlling the UI. Rebuild after changing enablement. Each API also checks runtime configuration.
3. Enter any mode. Open **Feedback & privacy**, submit a test note without sharing statistics and verify it with `npm run db:feedback`. Enable statistics, close the dialog, browse, change modes and inspect a project. After 15 seconds run `npm run db:report`. Turn statistics back off. Verify the totals stop increasing. Stop the app and database with Ctrl+C.
4. For a failure test stop the database first. A feedback attempt must keep its draft and show failure. Restart the database, then retry without editing. Only one copy of that submission should exist. Contact delivery uses a separate webhook under #73.

## Private dashboard

1. [Create a GitHub OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) with homepage `http://localhost:3000` and callback `http://localhost:3000/api/auth/callback/github`. Use a separate app for each stable deployment origin, with HTTPS outside loopback. Leave untrusted preview branches unconfigured.
2. Set `NEXTAUTH_URL` to the exact homepage origin, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` from that app, and `NEXTAUTH_SECRET` to a fresh random secret. Generate it locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Keep these in ignored `.env.local` or the environment secret manager. Never paste secrets in chat or commit them.
3. Restart the server. Open [/owner](http://localhost:3000/owner) and sign in as **Mystify7777**. The server checks GitHub account ID `80870997` at [sign-in](https://next-auth.js.org/configuration/callbacks) and verifies the [session](https://next-auth.js.org/configuration/nextjs) before each private report. It requests no additional GitHub scopes. The owner session lasts at most one hour. Sign out before leaving a shared device. Visitor Reset is separate. Missing credentials keep the page locked.
4. Compare 7, 14 or 30 UTC calendar days including today. Visits crossing midnight count on each active day and once in the period. Apps and projects share a mode filter. Projects rank by total active time across detail and live windows. Average time divides project time by distinct visits to that project. Repeat visits subtract one visit per unique browser within the selected period and mode. Switching modes within one visit counts once in All modes and once in each participating mode. Never add mode counts together. The feedback card counts all categories in the selected period. The inbox covers the last 90 days independently, with six messages per page. Feedback is untrusted plain text. New and existing messages start unread. The unread count covers all categories for 90 days. Opening the inbox leaves status unchanged. Mark messages reviewed or unread, or archive to hide them from Inbox. Restore them from Archived. Archiving preserves period totals and the original retention deadline.

### Return rate

For the selected UTC period, each measured browser counts once. A browser is returning if any sample in the period belongs to its second or later visit in the rolling 30-day history. All other active browsers count as new. The return rate is returning browsers divided by all active browsers. With no activity the rate is undefined. The daily chart applies the rule independently to each day. A browser can be new on Monday and returning on Thursday, contributing only to returning for the week.

The 30-minute visit gap still applies across midnight. Earlier visits outside the selected period count toward visit order while retained. Visits beyond 30 days, cleared storage and different devices can make a returning person appear new. This is a repeat-visit measure. It cannot establish how many first-time visitors came back after a particular number of days.

### Week over week

The owner comparison uses two consecutive seven-day periods ending at midnight UTC today. The 7/14/30-day selector and inbox filters leave these windows unchanged. Each week counts distinct visits and browsers independently. Average active time uses total milliseconds divided by visits. Return rate uses the retained visit order described above, so earlier weeks have less prior history available. Feedback includes every category and status, even without analytics consent.

Changes use the raw values before rounding. Return rates use percentage points. Other metrics show the relative change from the previous week. “From zero” marks a positive value with no prior count. A dash marks unavailable averages or rates. Incomplete tracking and gaps in collection can make a week appear quieter.

### Private CSV downloads

Sign in to the owner dashboard. Each CSV link requests a fresh report. The overview exports the selected UTC period total followed by one row per day, including days with no activity. Avoid summing the total with the daily rows. Modes include active time shares. Under **Where time goes**, the active tab and mode determine which apps or projects are exported. Durations are seconds. Empty averages and rates indicate missing denominators.

The inbox CSV includes every page matching the current status and category in the last 90 days. Choose Archived for archived messages. Exports omit browser and submission identifiers. Feedback includes private text and UTC timestamps. Keep downloads private and remove local copies when no longer needed. Spreadsheet formula prefixes are escaped with a leading apostrophe. Import messages as text. Downloading leaves message status unchanged.

Each request to `/owner/export` checks the owner session before reading data. Downloads use UTF-8 CSV and private, no-store responses. The public summary has no export controls.

## Limited visitor summary

When `INSIGHTS_ENABLED=true` and `INSIGHTS_SUMMARY_URL` is set, rebuild for the command to appear. Choose **Visitor insights** in the command palette or enter `insights` in the terminal in Explorer or Engineer. Recruiter has no command. Anyone can switch modes or call `GET /api/insights/summary` directly. This endpoint is public and has no filters. It uses a separate connection and reads only `insights.public_summary`.

The last 30 days must include at least ten measured browser IDs. Until then the response is `{"summary":null}`. Visits round to tens and average active time per visit to 15 seconds. The leading mode by active time appears only with a single winner and at least five browsers using it. Counts can lag by up to an hour due to shared caching. No messages, browser IDs, project rankings or individual histories are returned. These thresholds reduce small-group exposure but cannot guarantee anonymity. Remove the summary connection and redeploy to disable sharing, then purge shared caches.

## How to read the CLI report

The report covers the last 30 days of accepted samples. Dimensions are sorted by **total active seconds** within each group. The first mode is the one with the most observed time. Compare average seconds per participating visit to distinguish popularity from depth. Recruiter is the default, so raw totals alone cannot establish preference.

| Field | Meaning |
| --- | --- |
| Visits | A sequence of samples from one browser. A gap of at least 30 minutes between server receipts starts a new visit. Reloads and tab changes reuse the browser ID. |
| Unique browsers | Distinct measured random IDs in the selected group. Clearing storage, changing devices or opting in again creates a new ID. Several people can share a browser. |
| Active seconds | Sum of measured foreground time after entry and consent. Pauses on blur, hidden tab, feedback or summary dialog and after 60 seconds without input. The clock resumes on input or focus. |
| Average | Active seconds divided by distinct visits with time in that group. A single visit can contribute to several groups. Never sum the group visit counts. |
| Share | Percent of all measured time. Mode and surface are separate views of the same time. Projects are a subset. |
| Surface and project | Active shell window, palette or desktop. Project IDs are attached only to a known shared detail or live window. No keystrokes, URLs, cursor paths, inspection inside embeds or private form data. |

Example from the database test: one browser spends 10 seconds in Recruiter, 5 in Explorer and returns an hour later for 15 more in Explorer. A second browser spends 30 seconds in Explorer. Expect 3 visits, 2 browsers, 60 total seconds, 20 per visit and 50 in Explorer.

This is a sample of consenting visitors. Very short visits, rejected requests, suspended tabs, iframe focus and failed final sends can undercount. Public clients can submit synthetic data. Use these figures to improve navigation, never as verified headcounts or evidence of delivered business outcomes.

## Data boundaries

- New browsers default to measurement with a 90-day random ID. Returning browsers with a saved mode and no previous ID stay off. Turning analytics off stores only an off marker that survives Reset. Do Not Track, Global Privacy Control or unavailable storage suppress measurement. Opt-out or Reset removes the local ID. Neither removes previously submitted records.
- `POST /api/analytics` receives an event ID, browser ID, mode, allowed surface, optional registry project ID and 1–30,000 active milliseconds. Samples flush every 15 seconds and at relevant transitions. Duplicate event IDs are ignored. Analytics requests include same-origin cookies so the server can discard samples received during a verified owner session. Cookies are never stored with activity. Signed-out browsing, including after session expiry, follows the saved analytics preference. Existing records remain unchanged. Feedback and public summary requests omit cookies.
- `POST /api/feedback` accepts a submission ID, mode, category and 1–1,500 characters. It saves plain text independently of analytics. The UI only confirms a successful database response. An unchanged retry reuses the ID. `npm run db:feedback` prints the latest 50 in JSON. Treat all entries as untrusted private text.
- Both routes require JSON, bound actual bytes and reject mismatched browser origins. Limits are 120 analytics calls per minute and five feedback attempts per ten minutes, per address per warm instance. Address handling follows the contact proxy configuration. IPs are not written to insights tables. Review provider logs separately. Set upstream abuse limits before public launch.

## Preview and production handoff

1. Provision separate databases for development, preview and production. Use a managed Postgres endpoint with provider-required TLS and pooling. Keep preview test traffic isolated. Never point local tooling at production by default.
2. Set `INSIGHTS_ADMIN_URL` in a trusted operator shell only. Check the host and intended database before running commands. Apply the repeatable `001-foundation.sql`, `002-public-summary.sql`, `003-feedback-status.sql` and `004-contact.sql` via `npm run db:migrate` from the release commit. Do not migrate in a build or request handler. Add subsequent migrations explicitly and keep changes backward compatible.
3. Provision three separate runtime roles without inherited privileges and apply the grants below. Set their pooled URLs as `INSIGHTS_DATABASE_URL` (writer), `INSIGHTS_READER_URL` (owner) and `INSIGHTS_SUMMARY_URL` (optional public summary). Confirm the writer cannot read and the summary role cannot read feedback, raw activity or sessions. Verify the summary role cannot write and the owner can update only feedback status. Configure GitHub and the session secret as above. Enable `INSIGHTS_ENABLED=true` at build and runtime for accepted environments. Keep operator credentials out of Vercel. Use independent webhook destinations for contact tests and production.
4. Apply migration `005-retention.sql`. Create a dedicated `observatory_retention` login, grant `USAGE ON SCHEMA insights` and `EXECUTE ON FUNCTION insights.prune_expired()` only, and set its pooled connection as `INSIGHTS_RETENTION_URL`. Set an independent random `CRON_SECRET` in each environment. Vercel calls `/api/cron/retention` daily at 04:00 UTC on Production. The function deletes activity older than 30 days and feedback and contact older than 90 days. Monitor the daily invocation for success. `npm run db:prune` remains available to operators for manual recovery.
5. Run the [release checklist](../deployment-roadmap.md) on preview and again after promotion. Verify a broken database cannot prevent opening the portfolio. To stop collection disable the flag and redeploy. The CLI reads the environment first, then `.env.local`. CLI reports and pruning use the operator connection exclusively.

```sql
GRANT USAGE ON SCHEMA insights TO observatory_writer, observatory_reader, observatory_summary;
GRANT INSERT ON insights.activity TO observatory_writer;
REVOKE INSERT ON insights.feedback FROM observatory_writer;
GRANT INSERT (submission_id, mode, category, message) ON insights.feedback TO observatory_writer;
GRANT INSERT (submission_id, name, email, message) ON insights.contact_messages TO observatory_writer;
GRANT SELECT, UPDATE (status) ON insights.contact_messages TO observatory_reader;
GRANT UPDATE (status) ON insights.feedback TO observatory_reader;
GRANT SELECT ON insights.sessions, insights.feedback TO observatory_reader;
GRANT SELECT ON insights.public_summary TO observatory_summary;
```

## Private contact inbox

After migration 004 and role grants, set CONTACT_DELIVERY=inbox and rebuild. This uses the writer and owner reader URLs independently of analytics consent. The webhook is bypassed. Without a configured destination at build time, the contact window offers direct links. A database failure preserves the draft for retry. Identical retries within the open form reuse the submission ID.

Contact messages include the visitor's name, email and message. The owner can open an email draft, mark reviewed, archive or restore. Email addresses are visitor-supplied and unverified. Messages never enter feedback, exports or the public summary. Schedule daily pruning before launch. A missing or failed schedule leaves expired rows in storage even after the 90-day dashboard cutoff.
