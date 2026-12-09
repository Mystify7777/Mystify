# Design note: Profile App (issue #11)

The Evidence Card shows that the engineer can build. Profile explains the engineer behind the decisions: engineering identity, progression, working principles, current direction. It is the second consumer of the [application contract](../adr/0001-shell-application-contract.md).

## What Profile may say, and where each claim comes from

Profile holds two kinds of statement and keeps them apart (Category Integrity applied to itself):

- **REGISTRY**: derived at render time from `data/registry`. Never copied. Examples: which projects are active, the AquaVeda version chain, the engineering-identity pattern's name.
- **AUTHORED**: curated statements the owner already wrote in Master Context v2. Each carries its source section. None is composed by this app.

Nothing else is allowed. There is no employment history, no skills matrix, no invented dates. If a fact has no source, it is not in Profile.

| Content                                                                                  | Kind                | Source                      | Recruiter | Explorer | Engineer |
| ---------------------------------------------------------------------------------------- | ------------------- | --------------------------- | :-------: | :------: | :------: |
| Name, degree, institution (full), graduating year                                        | AUTHORED            | MC v2 Appendix              |     ✓     |    ✓     |    ✓     |
| What the engineering identity keeps apart (five separations)                             | AUTHORED            | MC v2 §5.1                  |     ✓     |    ✓     |    ✓     |
| Working lessons per project                                                              | AUTHORED            | MC v2 §5.3                  |  first 3  |   all    |   all    |
| Current direction (Active, and Planned shown separately, with each engineering identity) | REGISTRY            | project `status`            |     ✓     |    ✓     |    ✓     |
| Progression: version chain, scope progression, candidate pattern                         | REGISTRY + AUTHORED | `version`, MC v2 §5.2, §5.4 |     -     |    ✓     |    ✓     |
| Recognition beyond the Evidence Card (LeetCode, Hacktoberfest)                           | AUTHORED            | MC v2 Appendix              |     ✓     |    ✓     |    ✓     |
| External links                                                                           | AUTHORED            | one module                  |     ✓     |    ✓     |    ✓     |
| Profile node: references, provenance tags, raw registry fields                           | REGISTRY + AUTHORED | all of the above            |     -     |    -     |    ✓     |

## No duplication of the Evidence Card

Profile does not repeat the Evidence Card's thesis, principle sentence, credentials line (CGPA, SIH), quick-signal counts, or its role line. It names the engineering identity (the pattern's name) and then explains it, which the card does not. A test compares every Profile string against the card's copy and the registry pattern statement.

## Lenses

One data set, three lenses. `PROFILE_DEPTH` is the only place that decides what a mode shows (same idea as Projects' `MODE_DEPTH`). Mode changes the order, the depth and the naming; identity facts are identical in every mode (Schema Law 02: modes are presentation, not alternate realities).

- **Recruiter** (`identity`): identity, first three lessons, direction, recognition, links.
- **Explorer** (`progression`): progression leads, then all lessons, direction, recognition, links.
- **Engineer** (`node`): the profile node leads, with every statement tagged AUTHORED or REGISTRY.

## Linking back from Projects

Profile declares `accepts: ["project", "pattern"]`.

- A **project** target shows what that project says about the engineer: its engineering identity, the lesson(s) that reference it, and its step in the scope progression.
- A **pattern** target focuses the engineering-identity pattern.
- An unknown target shows the shared `not-found` notice above the normal profile, never a silent drop.

`profileLaunchRequest(target)` builds the launch request. Projects calls it once the shell can launch other apps (see Decisions, item 4).

## Links

`src/data/profile/links.ts` is the single list of external links. The Recruiter contact card still carries its own copy of two of them; a test fails if the two ever differ, so they cannot drift while the card is repointed later.

## Decisions for the owner

1. **Authored statements.** Everything AUTHORED comes from Master Context v2. Please confirm those lessons and the scope progression are approved for public display; I did not add or reword claims.
2. **New data domain.** Profile content lives in `src/data/profile`, outside the six frozen registries. Making it a registry (or adding a Principle registry) is a schema decision I did not make.
3. **History is intentionally thin.** The only dated facts that exist are the Hacktoberfest start year and the graduation year. I did not build a timeline from invented dates. Dated career or learning history would need to come from you.
4. **Contract gap.** An app can only change its own intent (`AppProps.navigate`). Projects cannot launch Profile, and Profile cannot launch Projects. The link-back needs a small, optional addition to the contract (a `launch` function on `AppProps`). That amends ADR-0001, so I left it as its own change.
5. **Engineer relationships are profile-local.** The ontology has no edge type linking an authored profile to projects or patterns, and I did not invent one. The node lists references plainly; #15 (graph) can formalize them.
6. **Not mounted.** `profileApp` is ready to append to `createAppRegistry([...])` when the shell adopts the registry. The shell is not touched here.
