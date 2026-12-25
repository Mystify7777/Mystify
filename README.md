# Mystify Observatory

[Visit the portfolio](https://mystify-observatory.vercel.app/) · [Customize your own copy](CUSTOMIZE.md) · [Backend setup](docs/engineering/insights.md) · [Open issues](https://github.com/Mystify7777/Mystify/issues)

Mystify is Aryan Kumar’s portfolio, presented as an interactive desktop with three ways to explore the same work. A recruiter can skim a project and download a résumé. A curious visitor can follow its earlier versions. An engineer can inspect the decisions behind it and follow the evidence back to source.

The repository does not currently include a root license. Do not assume that cloning or the customization guide grants permission to redistribute the source or reuse its assets.

## Try it in two minutes

| Perspective | Starting point | What to look for |
| --- | --- | --- |
| Recruiter | Open a featured project, then Profile | What Aryan contributed, which constraints mattered, credentials, résumé and Contact |
| Explorer | Open Discover or Journey | Relationships between projects, including the path from AquaVeda v0 to v2 |
| Engineer | Open Engine Room | Source-linked investigations, module maps and technical tradeoffs |

Use the status bar to change perspective. Open apps from the dock or search with **Ctrl+K**. In Terminal, type **help** to see the commands available in your current mode. **Esc** dismisses the active overlay.

## What’s built

- **Desktop shell** — movable and resizable windows, minimize and restore, snapping, mode-specific launchers, a command palette, keyboard navigation, responsive touch layouts and reduced motion. Reset Observatory clears local progress while preserving an explicit analytics opt-out.
- **Portfolio content** — a typed registry with 12 project records, including historical versions. Recruiter features AquaVeda v2, HaloTask Pro, CyberShield and StockSphere. Project details combine screenshots, case studies and evidence links where available. The guide uses authored answers.
- **Visitor tools** — Feedback & privacy, usage measurement with visitor controls, and a separate contact form. The site still renders its portfolio content without a database.
- **Owner tools** — a GitHub-protected [dashboard](https://mystify-observatory.vercel.app/owner) with visits, unique browsers, average active time, mode and project comparisons, CSV exports, feedback and a separate private contact inbox.

### Who sees what

| Entry point | Access |
| --- | --- |
| **Feedback & privacy** | Visitors can send feedback and change measurement preferences independently. |
| **Visitor insights** in the palette or **insights** in Terminal | Explorer and Engineer see rounded aggregates once at least ten measured browsers qualify in the last 30 days. |
| **Owner Dashboard** in the palette or **owner** in Terminal | All modes can open the sign-in page. Only the configured GitHub account can read private reports or messages. |

When analytics is configured, measurement starts enabled for new browsers. Visitors can turn off **Share usage statistics** to remove the random browser ID and stop collection. Do Not Track, Global Privacy Control and unavailable storage suppress measurement. A returning browser with a saved mode and no ID stays off after the 1.1.0 upgrade.

The ID lasts up to 90 days. Time counts while the page has focus and stops after a minute of inactivity. Visits are separated by 30 minutes of inactivity. These figures describe measured browsers, not verified individuals. Daily cleanup expires activity after 30 days and contact and feedback after 90 days. [Measurement and storage details](docs/engineering/insights.md)

## Run locally

Use Node.js 24 and npm from the repository root. No credentials are needed to browse the portfolio.

~~~sh
git clone https://github.com/Mystify7777/Mystify.git
cd Mystify
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). To add database-backed features, follow the [backend runbook](docs/engineering/insights.md) and [environment template](.env.example). Use a separate local database and GitHub OAuth app. Never copy production secrets into a clone.

## Where the code lives

One Next.js application serves the UI and API routes. The private npm workspace shares PostgreSQL contracts and queries with the application. Both build from the root lockfile.

| Path | Responsibility |
| --- | --- |
| [src/app](src/app) | App Router pages, metadata, owner routes and server endpoints |
| [src/components/shell](src/components/shell) and [src/state](src/state) | Desktop, app registration, commands, windows and visitor state |
| [src/data](src/data) | Projects, engineering records, profile, links and credentials |
| [src/features](src/features) | Mode experiences, apps, project views, analytics and dashboard |
| [packages/insights](packages/insights) | PostgreSQL migrations, validation, reporting and operator commands |
| [public](public) | Résumé, background images and project screenshots |

## Verification and releases

~~~sh
npm test
npm run type-check
npm run lint
npm run build
~~~

[Quality](.github/workflows/quality.yml) runs on pull requests into master and prod, and pushes to those branches. Keep scratch copies of the application outside the working tree so test discovery does not pick up duplicate suites.

1. Merge reviewed changes into **master** and verify its isolated Vercel Preview.
2. Use **major.minor.patch** for releases. Update the root [package.json](package.json) and [lockfile](package-lock.json) together. The status strip and the Explorer and Engineer terminal command **version** read the root version. The insights workspace is versioned independently.
3. Promote the verified commit through a PR from **master** to **prod**. Vercel deploys prod to the public domain. Verify the live version, owner access and scheduled cleanup.

## What remains

**1.2.0** includes a refreshed résumé, dismissible Recruiter Quick Access on small screens, compact window navigation and the [simulated terminal recovery experience](https://github.com/Mystify7777/Mystify/pull/280). Below 1024px, browser Back returns from a project detail to its list when opened there, then to the previous app or desktop. Forward restores the view during the same session. Shared project URLs still work.

**1.2.1** keeps Recruiter project shortcuts below Open quick access on compact screens so they no longer cover social links, privacy or project navigation.

**2.0.0** is planned for a full mobile redesign. The current release still uses compact sheets and the desktop shell.

- Follow the [post-release roadmap](https://github.com/Mystify7777/Mystify/issues/282) for priorities and acceptance order. Record the tested commit, environment and evidence on each ticket, with private data removed.
- [Post-release checks](https://github.com/Mystify7777/Mystify/issues/276) cover scheduled cleanup, populated dashboard and inbox behavior, additional browsers, physical touch devices and external destinations. Initial smoke coverage is not a substitute for these extended checks.
- Expand source-backed investigations and Explorer stories where projects have enough evidence. Keep missing evidence visible as a gap.
- See [open issues](https://github.com/Mystify7777/Mystify/issues) and the [post-release roadmap](https://github.com/Mystify7777/Mystify/issues/282) for current priorities. The [deployment roadmap](docs/deployment-roadmap.md) and [audits](docs/audits) capture earlier decisions and test results; older design documents describe intent and may differ from the shipped application.
