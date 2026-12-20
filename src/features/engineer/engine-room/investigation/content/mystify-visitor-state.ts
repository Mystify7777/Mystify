import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import type { Investigation, InvestigationStep } from "../types";

const PROJECT_ID: RegistryId = "mystify";

// The repository comes from the registry record, never a second copy, so the
// investigation and the portfolio cannot name different repositories.
const registryRepository = getProject(PROJECT_ID)?.repository;
if (registryRepository?.host !== "GITHUB") {
  throw new Error(
    `${PROJECT_ID} needs a GitHub repository in the registry to source this investigation.`,
  );
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;

/** Claims were read from Mystify at REVISION. Update the revision only after re-checking them. */
const REVISION = "1a8fdaa1d0611c197ae1cecf197e3e127238ed10";
const REPO = `${REPOSITORY}/blob/${REVISION}`;
const STORY_URL =
  "https://github.com/Mystify7777/stories/blob/ae6e46c95e5094573e4a8ca7101695492e3fb3ef/stories/mystify-observatory/10-the-visitor-owns-the-state.md";

const shell = (path: string) => ({
  label: path,
  href: `${REPO}/src/components/shell/${path}`,
});

const stages: InvestigationStep[] = [
  {
    id: "list",
    name: "Name what is remembered",
    basis: "Verified in source",
    claim:
      "The Observatory keeps a list of the browser storage keys it uses for visitor preferences and activity.",
    detail: [
      "Eleven keys use local storage. Two use session storage for the background choice and a marker that prevents counting the same tab twice.",
      "Each entry names the storage area and describes what the visitor will lose on reset.",
      "The separate list of keys to keep is empty at this revision.",
    ],
    evidence: [
      shell("visitor-data.ts"),
      { label: "docs/visitor-state.md", href: `${REPO}/docs/visitor-state.md` },
    ],
  },
  {
    id: "guard",
    name: "Fail when a key is missing",
    basis: "Verified in source",
    claim:
      "A test fails when the source gains an Observatory-style storage key that is on neither list.",
    detail: [
      "The test walks the source files and collects string literals that start with one of the two Observatory prefixes (a dot-separated name, or a colon-separated one).",
      "Each key has to appear in the visitor list or the list of exceptions. The failure message identifies the key and file.",
      "It only sees keys written as plain string literals in that shape. A key built at run time, or with another prefix, would not be found.",
    ],
    evidence: [shell("visitor-data.test.ts")],
  },
  {
    id: "promise",
    name: "Build the confirmation from the list",
    basis: "Verified in source",
    claim:
      "The command palette builds its reset confirmation from the same list the reset function uses.",
    detail: [
      "The dialog's lines come from the visitor list, with repeats removed and bookkeeping entries left out of the itemised text.",
      "Cancel has the initial focus, so a stray Enter or Space cannot confirm the reset.",
      "Opening the dialog leaves the data intact. The visitor has to confirm before the reset begins.",
    ],
    evidence: [
      shell("reset-observatory-dialog.tsx"),
      shell("reset-observatory.dom.test.tsx"),
    ],
  },
  {
    id: "memory",
    name: "Reset in-memory preferences",
    basis: "Verified in source",
    claim:
      "Some of the visitor's choices live in memory as well as in storage, so the reset clears memory first and by name.",
    detail: [
      "The reset clears visitor state in the shell, session log and chaos controls. It also clears cached dock order, auto-hide preferences, recent commands and background choices.",
      "Registered commands are application configuration and stay.",
      "Clearing storage last removes any values written back during the memory reset. The browser then reloads the entry page without the query string or hash.",
    ],
    evidence: [
      shell("reset-observatory.ts"),
      shell("visitor-data.ts"),
      shell("return-to-entry.ts"),
    ],
  },
  {
    id: "storage",
    name: "Clear exactly those keys",
    basis: "Verified in source",
    claim:
      "Storage is cleared key by key from the list, never by prefix, and a blocked storage area does not stop the rest.",
    detail: [
      "Each listed key is removed on its own, and the result says which keys were cleared and which failed.",
      "The tests check that a key with a matching prefix survives if it is absent from the list.",
      "If one storage area throws, the other is still cleared, and if both are unavailable every key is reported as failed without an error.",
    ],
    evidence: [shell("visitor-data.ts"), shell("visitor-data.test.ts")],
  },
  {
    id: "path",
    name: "Two controls share one reset function",
    basis: "Verified in source",
    claim: "Both places a visitor can start a reset call the same function.",
    detail: [
      "The command palette and the desktop context menu both call resetObservatory() after confirmation. The context menu's Hard reset shows a short summary instead of the itemised list.",
      "The context menu used to have its own prefix-based reset that left memory alone. At this revision that function is gone and the project's visitor-state document no longer lists it as an open follow-up.",
      "The Engineer terminal's storage command reads matching local storage keys by prefix and shows their sizes.",
    ],
    evidence: [
      shell("observatory-shell.tsx"),
      shell("context-menu.tsx"),
      shell("context-menu.dom.test.tsx"),
      { label: "docs/visitor-state.md", href: `${REPO}/docs/visitor-state.md` },
      {
        label: "terminal-app.tsx",
        href: `${REPO}/src/features/terminal/terminal-app.tsx`,
      },
      {
        label: "terminal-commands.ts",
        href: `${REPO}/src/features/terminal/terminal-commands.ts`,
      },
    ],
  },
];

const limits = [
  "The reset function specifies the order. The tests check the outcome without asserting the call order.",
  "The coverage test finds keys only when they are plain string literals in the two known shapes.",
  "The dialog and reset tests ran in a simulated browser environment. This investigation did not exercise the reset in a real browser.",
  "Neither caller displays the returned list of failures. A blocked removal can leave saved preferences in place after the reload.",
  "The story chapter cited here was written at an earlier revision, where the context menu still had its own reset. This investigation reads the later revision.",
  "The examples use fictional values.",
];

const verification = [
  "All 65 tests across four files passed for visitor data, reset confirmation and the context menu.",
];

export const mystifyVisitorState: Investigation = {
  id: "mystify-visitor-state",
  projectId: PROJECT_ID,
  title: "The visitor owns the Observatory state",
  question:
    "A portfolio remembers a few things about each visitor. What makes a reset mean what its confirmation says?",
  views: { walkthrough: "Reset path", model: "Cases" },
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote:
      "This revision includes the shared reset function. The linked chapter describes the earlier separate context menu implementation.",
    story: {
      label: "Mystify Observatory, chapter 10: The visitor owns the state",
      href: STORY_URL,
    },
  },
  steps: stages,
  model: {
    caption:
      "Step through a simulated reset. The examples leave your browser settings untouched.",
    scenarios: [
      {
        id: "order",
        name: "Why memory goes first",
        frames: [
          {
            id: "before",
            title: "A saved dock order",
            facts: [
              { label: "Stored order", value: "set" },
              { label: "Copy in memory", value: "set" },
            ],
            note: "Dock order is held in storage and in memory.",
          },
          {
            id: "wrong",
            title: "If storage were cleared first",
            facts: [
              { label: "Stored order", value: "cleared" },
              { label: "Copy in memory", value: "not reset yet" },
            ],
            note: "A subscriber could write an old preference back when memory changes. The source comment describes this risk. The tests do not reproduce it.",
          },
          {
            id: "right",
            title: "Memory first, then storage",
            facts: [
              { label: "Copy in memory", value: "forgotten" },
              { label: "Stored order", value: "cleared" },
              { label: "Page", value: "loaded afresh" },
            ],
            note: "After resetting memory, the function removes the saved dock order. In this example the removal succeeds and the reloaded page uses the default order.",
          },
        ],
      },
      {
        id: "look-alike",
        name: "A key that only looks like ours",
        frames: [
          {
            id: "keys",
            title: "Two keys in local storage",
            facts: [
              { label: "On the visitor list", value: "the saved perspective" },
              {
                label: "Not on the list",
                value: "an unlisted key with the same prefix",
              },
            ],
            note: "Both start with the same prefix.",
          },
          {
            id: "reset",
            title: "After Reset Observatory",
            facts: [
              { label: "The saved perspective", value: "removed" },
              { label: "The unlisted key", value: "kept" },
            ],
            note: "The reset removes listed keys one by one. A prefix sweep would have removed both, including data that may not be the visitor's.",
          },
        ],
      },
      {
        id: "blocked",
        name: "Local storage blocks removal",
        frames: [
          {
            id: "blocked",
            title: "Local storage throws on removal",
            facts: [
              { label: "Local keys", value: "all fail" },
              { label: "Session keys", value: "cleared" },
            ],
            note: "Each key is tried on its own, so a blocked area does not stop the other.",
          },
          {
            id: "report",
            title: "What the reset returns",
            facts: [
              { label: "Cleared", value: "the session keys" },
              { label: "Failed", value: "every local key, by name" },
            ],
            note: "The function returns the failed key names, but both callers reload without displaying this report.",
          },
        ],
      },
    ],
    lesson:
      "Use one list to describe and clear saved preferences. Clear cached copies first and make failures visible to the visitor.",
  },
  verification: { ranOn: "21 December 2026", lines: verification },
  limits,
};
