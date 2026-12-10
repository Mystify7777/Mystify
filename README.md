# Mystify Observatory

The implementation repository for Mystify Observatory, a portfolio experience built around Recruiter, Explorer, and Engineer perspectives.

## Development

```bash
npm install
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
