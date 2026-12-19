# Trash (Recycle Bin / Archive Vault / Null Container)

The dock's last application. Issue #162.

## What it is

An **archive of retired projects**, not a deletion bin. It is a read-only record
of the registry's projects whose status is `ARCHIVED`, each with the reason it
was retired. Nothing is ever deleted from it, and a visitor cannot put anything
in it.

The dock icon is a trash can and the modes call it a Recycle Bin, an Archive
Vault and a Null Container, so the window says so in its first line: "Nothing
here is deleted."

Why this and not a bin for deleted things: nothing in the product lets a visitor
delete anything (unpinning was removed in #140; desktop icons have no remove
action), so a bin for visitor-deleted items would always be empty. Retired work
is the only honest content there is.

## Rules

- **Only what the registry records.** Retired means status `ARCHIVED`, nothing
  inferred from names, versions or successor links. A missing `archiveReason`
  or `archivedAt` is said to be missing, never filled in. (`aquaveda-v0`
  currently has neither: fill them in `src/data/registry/data.ts` and they will
  appear.)
- **It collects nothing.** No form, no input, no claim that anything is sent or
  kept. See the "it collects nothing" tests.
- **Same entries in every mode.** Modes change the name and depth only:
  Recruiter sees the work and the reason; Explorer adds what followed it;
  Engineer adds the registry identifiers.

## Names

`TRASH_NAMES` in `model.ts` is the one list of names. Both the dock's tooltip
(`TIP_NAMES` in `dock.tsx`) and the window title (the app's `titles`, resolved
by `appTitle` in `components/shell/apps`) are built from it, so they cannot
disagree. The dock _label_ stays "Trash" in every mode on purpose; anything else
that names the app for a visitor (window title, palette command, the "Back to"
control in Projects, an Index description) uses `appTitle(app, mode)`.

## Not here yet: Leave Feedback / Submit Observation

Deliberately absent. Neither has a destination, and contact delivery (#73) is
unverified, so a "sent" message could not be honest. When #73 is verified, add
the action to `trash-app.tsx` and extend the "it collects nothing" test, which
currently forbids any input or delivery wording, to describe what it now does.
