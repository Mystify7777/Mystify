# Mystify Observatory

The implementation repository for Mystify Observatory, a portfolio experience built around Recruiter, Explorer, and Engineer perspectives.

## Development

Use Node 24 and npm from the repository root. The Next.js app and the private
`@mystify/insights` backend workspace build together. For local PostgreSQL,
opt-in analytics, the private `/owner` dashboard and the limited visitor summary, see the [backend runbook](docs/engineering/insights.md).
See the [deployment roadmap](docs/deployment-roadmap.md) for release gates.

```bash
npm ci
npm run dev
```

## Project checks

Run the checks that protect application correctness during development:

```bash
npm test
npm run type-check
npm run lint
npm run build
```

Formatting is intentionally not part of push or pull-request checks. When the project or a substantial feature is ready for a formatting pass, run:

```bash
npm run format
```

The existing design documents and implementation history are retained under `docs/` and the legacy reference folders. They are references, not prerequisites for building the portfolio experience.

The feature backlog is maintained in GitHub Issues, beginning with issue #1 and proceeding through the dependency order defined there.
