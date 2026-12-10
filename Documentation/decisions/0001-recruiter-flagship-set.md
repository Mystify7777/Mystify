# 0001 — Recruiter flagship set

**Status:** Accepted
**Date:** 2026-12-10
**Decided by:** Project owner
**Raised during:** Issue #14 (dedicated Mystify registry entry)

## Context

Master Context v2 (sections 4.1 and 7.5) and issues #6, #29 and #32 lock the
Recruiter flagship sequence at exactly three projects: Mystify Observatory,
CyberShield and HaloTask Pro. Mystify is shown first, with a special card
labelled "The system you're currently exploring".

Since those specifications were written:

- The owner's profile README (2026-11-12) moved Mystify out of the primary
  featured set into the Portfolio tier, marked early / experimental, and
  featured StockSphere instead.
- Mystify has no deployment, so the visitor cannot compare the system they are
  inside with a live, deployed example of it.
- The Recruiter experience exists to demonstrate the owner's other work. Using
  the Observatory the visitor is already inside as one of its own flagship
  examples is circular.

## Decision

1. The Recruiter flagship sequence is **CyberShield, HaloTask Pro, StockSphere**,
   in that order. The order keeps the previous relative order of the two
   projects that stay and appends the promoted project; it is presentation and
   may be changed without amending this record.
2. Mystify Observatory is **not** a Recruiter flagship. It keeps its
   Portfolio / early-experimental positioning.
3. The Observatory special card treatment ("The system you're currently
   exploring") is removed, because no flagship card can carry it.

The rule that there are **exactly three** flagships, that membership comes from
the registry (`maturity.flagship`), and that order is fixed by
`FLAGSHIP_SEQUENCE` is unchanged.

## Supersedes

- Master Context v2, section 4.1 and section 7.5: flagship membership, order
  and the Observatory special card. The Master Context file is archival and is
  not edited.
- The acceptance criteria that name Mystify as one of the three flagships in
  issues #6, #29 and #32.

Nothing else in those documents is superseded. In particular the gateway copy
decision in issue #49 is unaffected.

## Consequences

- Mystify has no route in the Recruiter UI. Flagship cards are currently the
  only way to open a project view, so Mystify is reachable only in code until
  the project index (issue #8) ships. It still renders through the shared
  Projects App when requested, with no structural exception.
- StockSphere becomes reachable from the Recruiter workspace. Its card falls
  back to its registry summary because it has no `signal` or `capability`.
- `maturity.flagship` is removed from the Mystify record and added to
  StockSphere. `maturity.recruiter` is not set for StockSphere: nothing reads
  it and its meaning is not documented.
- Tests that asserted the previous three flagships and the special label are
  updated, and the special-card code is deleted.

## Follow-up (not part of this change)

- Post a comment on issues #6, #29 and #32 pointing to this record.
- Decide whether `maturity` belongs in the domain registry at all; that is
  tracked in the Mystify entry brief (schema question D8).
