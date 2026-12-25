# Make Mystify Observatory your own

Use this as an edit index for a person or coding agent. The [README](README.md) explains how the site works. Start with a local copy and a verified set of personal facts. The desktop works without a database, OAuth app or hosting account.

## 1. Start a separate copy

Use Node.js 24 and npm. Create an empty repository in your account, then replace YOUR-ACCOUNT and YOUR-REPO below. If you already forked the project, clone your fork instead and skip the two remote commands.

~~~sh
git clone https://github.com/Mystify7777/Mystify.git my-portfolio
cd my-portfolio
git remote rename origin upstream
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPO.git
git switch -c personalize
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). Check the original behavior before editing. Use your own content, images and credentials. Check reuse permissions before publishing. This repository does not currently include a root license file.

## 2. Give the agent a small, factual input

Copy this checklist into your task and fill in only what you want to publish. Keep passwords, database URLs, tokens and OAuth secrets out of the prompt.

~~~text
Public name, role, location if wanted, one-line introduction:
Education, dates, achievements and supporting sources:
Profile narrative, contributions, current work and technical principles:
GitHub username and numeric account ID, LinkedIn and Instagram URLs:
Résumé file, optional portrait and alternative text:
Site title, repository URL, intended public origin and brand assets:
Projects in display order, each with a stable ID, title, type, status,
  summary, personal contribution, dates, stack, repository and live URL:
For each project, available screenshots, constraints, decisions, tradeoffs,
  evidence links, earlier versions and related project IDs:
Credentials with issuer, date and public verification reference:
Features wanted: static portfolio / contact inbox / analytics / private dashboard
~~~

**Agent instructions** — Read the matching rows below and their types before editing. Keep working features intact. Reuse a component if changing its input is sufficient. Remove unsupported claims and obsolete links. Ask for missing facts that block publication. Never assign the original author’s work, grades, evidence, analytics or credentials to the new owner. Report changed files, checks performed and remaining placeholders.

## 3. Replace identity and public assets

These files contain distinct copies of personal information. Changing Profile alone leaves the Recruiter card, terminal and search previews unchanged.

| Edit | Start here | What to change |
| --- | --- | --- |
| Biography | [profile data](src/data/profile/data.ts) and [types](src/data/profile/types.ts) | Replace **profileData**, education, engineering identity, contributions, recognition and source labels. Replace references to the old source document. |
| Social links | [profile links](src/data/profile/links.ts) | Replace **PROFILE_LINKS** URLs and sources. Desktop, Profile and Contact share them. Keep supported IDs for the icons. |
| Recruiter overview | [recruiter content](src/features/recruiter/recruiter-content.ts) | Update **RECRUITER_IDENTITY**, **RECRUITER_CREDENTIALS**, **CATEGORY_INTEGRITY**, contact copy and project examples. Remove old CGPA and competition claims. |
| Résumé and portrait | [résumé](public/resume.pdf) and [portrait config](src/features/profile/portrait.ts) | Replace the PDF at the same path. If renamed, update **RECRUITER_RESUME_PATH** and search for other references. Leave **PROFILE_PORTRAIT** null for initials or supply a public image path and alt text. |
| Credentials | [credentials](src/data/certifications/data.ts) and [verification](src/data/certifications/verification.ts) | Replace the records and **VERIFICATION_REFERENCES** together. Only mark credentials verified with a matching public reference. |
| Terminal and source link | [terminal commands](src/features/terminal/terminal-commands.ts) and [desktop menu](src/components/shell/context-menu-model.ts) | Set **CREATOR** and **REPOSITORY_URL**. Check the terminal identity output and open the source link. |
| Search and sharing | [site metadata](src/app/site.ts), [share image](src/app/share/route.tsx), [icon](src/app/icon.svg) | Replace title, description, featured names, initials and artwork. The social preview is rendered by code. Set SITE_URL to your own HTTPS origin when hosted. |
| Visual identity | [intro signature](src/features/observatory-boot/signature-paths.ts), [mode entrances](src/features/mode-boot/content.ts), [background choices](src/components/shell/background-choice.ts), [backgrounds](public/images/background) | The signature is vector paths spelling Mystify. Recreate or replace the artwork if rebranding. Review visible boot copy and image paths. |
| Guide and story | [assistant](src/features/assistant/content.ts) and [Journey](src/features/journey/journey-model.ts) | Check authored answers, résumé references, journey framing and destinations against the new facts. |

## 4. Replace projects in dependency order

1. **Define records** in [registry data](src/data/registry/data.ts). Read [ProjectRecord and related types](src/data/registry/types.ts) first. The [store](src/data/registry/store.ts) supplies derived views. Keep its selectors intact unless the data shape changes.
2. **Build a mapping of old IDs to new IDs or removal.** Each project needs a unique, stable ID. Update constraints, tradeoffs, observations, patterns and discoveries in the same data file. Check project references in profile and credential records. Preserve predecessor and successor relationships only for real versions. Different projects need distinct IDs even if they have similar names.
3. **Choose presentation order** in [flagship content](src/features/recruiter/flagship-content.ts). **RECRUITER_SEQUENCE** controls the four featured cards. **FLAGSHIP_SEQUENCE** is a separate ordered list of the flagship tier. Match the latter to **maturity.flagship**. If using fewer cards, check layout assumptions and tests.
4. **Supply the detail views** using [case studies and evidence](src/features/projects/case-studies.ts), [project media](src/features/projects/project-media.ts) and [screenshots](public/projects). Key **CASE_STUDIES** and **PROJECT_MEDIA** by project ID. **DECISION_EVIDENCE** uses decision record IDs. Replace URLs, mobile image variants and captions. Remove unused personal files from your own copy.
5. **Check optional deep links.** Update [Observatory Index positions](src/features/observatory-index/authored.ts), [investigations](src/features/engineer/engine-room/investigation/registry.ts), [module maps](src/features/engineer/engine-room/module-map/registry.ts) and [themes](src/features/engineer/engine-room/themes/content.ts). Each registry imports authored files from its adjacent content folder. Remove entries with no replacement. Check that code citations reference a real repository, revision and path.
6. **Verify display and navigation** through [Explorer](src/features/explorer/explorer-model.ts), [Lab](src/features/lab/view-model.ts), [Journey](src/features/journey/journey-model.ts) and [project labels](src/features/projects/portfolio.ts). These mostly consume shared records. Edit only remaining authored assumptions.

A minimal record shape for an active application is shown below. Add it to the existing projects array and replace the example facts. A real project needs its own evidence before adding claims about results or availability.

~~~ts
{
  id: "garden-log",
  name: "Garden Log",
  type: "APPLICATION",
  status: "ACTIVE",
  summary: "A planting journal that works offline.",
  technologies: ["TypeScript"],
}
~~~

To trace a project before removing it, run the following with its actual ID. Also check the display name and related decision IDs.

~~~sh
git grep -n -i -e aquaveda-v2 -e AquaVeda -- src public
~~~

## 5. Choose what to connect

**Portfolio only.** Keep INSIGHTS_ENABLED false and leave database, webhook and OAuth credentials unset. Verify that your own direct contact links work. If you do not need the scheduled cleanup, remove the cron entry from [vercel.json](vercel.json) in your copy.

**Private dashboard.** Replace **OWNER_ID** in [owner authentication](src/features/owner/auth.ts) with your numeric GitHub account ID as a string before configuring sign-in. Confirm it through the GitHub profile API at https://api.github.com/users/YOUR-USERNAME using the **id** field. Update owner-specific tests, especially [access checks](src/features/owner/access.test.ts). Verify that an unrelated account remains denied. Never remove the ID check to fix a sign-in failure.

**Storage and hosting.** Start with [.env.example](.env.example) and the [insights runbook](docs/engineering/insights.md). Keep local values in an ignored .env.local file. Use separate databases, credentials and OAuth apps for separate environments.

| Capability | Settings and verification |
| --- | --- |
| Database | Run migrations 001–005 with **npm run db:migrate** and an operator-only **INSIGHTS_ADMIN_URL**. Keep this URL out of deployed application settings. Apply the restricted grants in the runbook. |
| Analytics and reports | Configure **INSIGHTS_DATABASE_URL** for writes, **INSIGHTS_READER_URL** for the owner and optionally **INSIGHTS_SUMMARY_URL** for limited public aggregates. Set **INSIGHTS_ENABLED=true** and rebuild. Check [measurement defaults](src/features/insights/measurement.ts) and [visitor disclosure](src/features/insights/visitor-tools.tsx) together before enabling collection. |
| Contact | Set **CONTACT_DELIVERY=inbox** with the writer and reader URLs. Check receipt in the private inbox independently of feedback. For a webhook, follow the alternative in the runbook. |
| GitHub OAuth | Set **NEXTAUTH_URL**, **NEXTAUTH_SECRET**, **GITHUB_CLIENT_ID** and **GITHUB_CLIENT_SECRET**. The callback is the exact origin plus **/api/auth/callback/github**. Use http://localhost:3000 for local development and your own HTTPS domain for production. Leave untrusted previews unconfigured. |
| Retention | Set **CRON_SECRET** and **INSIGHTS_RETENTION_URL** for the restricted cleanup role. Verify the daily invocation when hosted. Outside Vercel, arrange an equivalent schedule. |
| Deployment | Connect your own repository root to a new Next.js project using Node 24. Select your production branch explicitly. Set **SITE_URL** to your verified HTTPS origin. Check Preview first, then confirm production aliases, OAuth and the share image. |

## 6. Finish the handoff

Run these from the repository root. Review every hit in source and tests. Historical references can remain clearly attributed. Update fixtures and assertions for the new facts while preserving checks for navigation, access restrictions and evidence quality.

~~~sh
git grep -n -i -E 'Aryan Kumar|Mystify7777|80870997|primal[.]_|BCET|CGPA 8[.]4|Master Context v2|mystify-observatory[.]vercel[.]app' -- src public
npm test
npm run type-check
npm run lint
npm run build
~~~

- Open all three perspectives at desktop and phone sizes. Follow each featured card, screenshot, evidence link and version transition. Confirm your own résumé downloads.
- Check the gateway signature, social links, terminal creator text, Assistant, Credentials, browser title, icon and **/share**.
- Verify **owner** and **Owner Dashboard** open your private sign-in gate. Anonymous **/owner/export** must return 401. If analytics is enabled, test default state, opt-out, reload, Reset, Do Not Track and Global Privacy Control.
- Replace this repository’s README links and deployment instructions in your copy. Review public assets, documentation and inherited history before publishing. A normal clone retains earlier commits.
- Deliver a short report with the replacement mapping, intentionally omitted content, test results and anything still awaiting verification.
