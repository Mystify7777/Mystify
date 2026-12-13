import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import type { Investigation, InvestigationStep } from "../types";

const PROJECT_ID: RegistryId = "halotask";

// The repository comes from the registry record, never a second copy, so the
// investigation and the portfolio cannot name different repositories.
const registryRepository = getProject(PROJECT_ID)?.repository;
if (registryRepository?.host !== "GITHUB") {
  throw new Error(
    `${PROJECT_ID} needs a GitHub repository in the registry to source this investigation.`,
  );
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;

/** Claims were read from HaloTask Pro at REVISION. Update the revision only after re-checking them. */
const REVISION = "a86b6bc4bd4a9db72c4297662c78f7a52db22652";
const REPO = `${REPOSITORY}/blob/${REVISION}`;
const STORY_URL =
  "https://github.com/Mystify7777/stories/blob/b7851046466a850708fbe1abe650f1a7d1f7676e/stories/halotask-pro/03-the-queue-is-a-promise.md";

const client = (path: string) => ({
  label: path,
  href: `${REPO}/halotasks-client/src/${path}`,
});
const server = (path: string) => ({
  label: `server/${path}`,
  href: `${REPO}/halotasks-server/${path}`,
});

const stages: InvestigationStep[] = [
  {
    id: "persist",
    name: "Save locally",
    basis: "Verified in source",
    claim:
      "The changed task list and its queue entry are written in one IndexedDB transaction.",
    detail: [
      "Both are stored or neither is, so a reload cannot show a change that has nothing queued to carry it.",
      "The screen renders after the commit resolves.",
    ],
    evidence: [
      client("offline/localMutations.ts"),
      client("offline/localMutations.test.ts"),
    ],
  },
  {
    id: "queue",
    name: "Queue intent",
    basis: "Verified in source",
    claim:
      "Each account has its own queue, which keeps current intent rather than every keystroke.",
    detail: [
      "Later edits fold into a pending create or update.",
      "Completing and re-opening are events, so completion entries are never merged or dropped by a delete.",
      "The old ownerless queue is discarded instead of being given to whoever signs in next.",
    ],
    evidence: [
      client("offline/syncQueue.ts"),
      client("offline/syncQueue.test.ts"),
    ],
  },
  {
    id: "identity",
    name: "Bind identity",
    basis: "Verified in source",
    claim:
      "A run captures the account and token together and uses both until it ends.",
    detail: [
      "The request interceptor checks the session and applies the bound token with no await in between.",
      "If either changed, the request is refused before it is sent.",
      "The server also rejects tokens whose version is out of date.",
    ],
    evidence: [
      client("services/api.ts"),
      client("offline/queueProcessor.credentials.test.ts"),
      server("src/middleware/auth.middleware.ts"),
    ],
  },
  {
    id: "send",
    name: "Send safely",
    basis: "Verified in source",
    claim:
      "Retries are recognised by the server, with a different key for each kind of change.",
    detail: [
      "A mutation ID is stored before anything is sent, then entries go out in batches.",
      "Create: the local ID is unique per user. Update: mutation ID plus fingerprint, for the last 25 per task.",
      "Completion: completion ID. Delete: an already missing task counts as success.",
      "Runs are serialised per account, across tabs where Web Locks exist.",
    ],
    evidence: [
      client("offline/batchTransport.ts"),
      server("src/services/taskSync.ts"),
      server("src/services/taskMutations.ts"),
    ],
  },
  {
    id: "settle",
    name: "Reconcile",
    basis: "Verified in source",
    claim:
      "An answer settles only what was sent; work done while it was in flight survives.",
    detail: [
      "The queue and task list are re-read and written in one transaction.",
      "An edit merged in mid-request stays queued as an update.",
      "A task deleted while its create was in flight gets a queued delete.",
    ],
    evidence: [
      client("offline/syncQueue.ts"),
      client("offline/reconcile.realdb.test.ts"),
    ],
  },
];

/** `entry` and `server` describe one entry after the outcome: an explanatory model, not captured runtime state. */
const outcomes = [
  {
    id: "ack",
    name: "Acknowledged",
    entry: "Removed",
    server: "Has the change",
    rest: "Run continues",
    note: "Anything merged into the entry after it was read is kept as a new update.",
  },
  {
    id: "lost",
    name: "Response lost",
    entry: "Kept",
    server: "May or may not have it",
    rest: "Run continues; the server skips later changes to a task whose batch change failed",
    note: "Timeouts, network errors, 5xx, 408 and 429 are retried on a later run. Server deduplication covers the case where the first attempt landed, within its limits.",
  },
  {
    id: "expired",
    name: "Session expired",
    entry: "Kept",
    server: "Refused (401)",
    rest: "Run stops; unattempted entries stay",
    note: "A 401 is about the credential, not the action. A late 401 from an earlier session does not sign out the current one.",
  },
  {
    id: "switch",
    name: "Account switched",
    entry: "Kept for its owner",
    server: "Not sent",
    rest: "Run stops before any new request",
    note: "Nothing is retried under the new account. Answers already received are settled in the owner's queue without being shown to the new account.",
  },
  {
    id: "refused",
    name: "Refused for good",
    entry: "Removed",
    server: "Did not apply it",
    rest: "Run continues",
    note: "Other 4xx answers are reported as rejected. A few have specific recovery first: a removed due date, or a completion for a deleted task.",
  },
  {
    id: "conflict",
    name: "Field conflict",
    entry: "Removed, shown to the user",
    server: "Wrote nothing",
    rest: "Run continues",
    note: "Applies to updates carrying the values they were based on. The person chooses Keep mine or Use theirs; that pending choice lives only in session memory.",
  },
];

const limits = [
  "Update retries are only recognised within the last 25 applied updates of a task. This is not unlimited exactly-once delivery.",
  "Across devices, ordinary fields are last-write-wins in server arrival order unless the update carries base values.",
  "Without Web Locks, runs are serialised within one page only.",
  "Queues are separated by account, not encrypted. Anyone with access to the browser profile can read IndexedDB.",
  "No deployed service was exercised for this investigation.",
];

const verification = [
  "Client offline and dashboard-sync tests: 583 passed in 35 files.",
  "Server sync and session-invalidation tests: 111 passed, 10 skipped. The real-MongoDB suite did not run because its database binary could not be downloaded.",
];

export const halotaskQueuePromise: Investigation = {
  id: "halotask-queue-promise",
  projectId: PROJECT_ID,
  title: "The queue is a promise",
  question:
    "HaloTask Pro accepts changes offline. What must stay true until the server has them?",
  views: { walkthrough: "Lifecycle", model: "Failure paths" },
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote:
      "the revision these claims were re-read against; the story reviewed an older revision, before server-side retry deduplication, batching and conflict handling",
    story: {
      label: "HaloTask Pro, chapter 3: The Queue Is a Promise",
      href: STORY_URL,
    },
  },
  steps: stages,
  model: {
    caption:
      "Pick what happens to one queued change. An explanatory model of the source rules: nothing is being sent.",
    scenarios: outcomes.map((outcome) => ({
      id: outcome.id,
      name: outcome.name,
      frames: [
        {
          id: outcome.id,
          title: outcome.name,
          facts: [
            { label: "Queue entry", value: outcome.entry },
            { label: "Server", value: outcome.server },
            { label: "Rest of the run", value: outcome.rest },
          ],
          note: outcome.note,
        },
      ],
    })),
  },
  verification: { ranOn: "10 December 2026", lines: verification },
  limits,
};
