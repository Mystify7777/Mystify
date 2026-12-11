import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";

/**
 * Investigations are authored walkthroughs of one engineering question, held
 * apart from registry data. They reference a project by id and never copy its
 * facts. Every claim carries one of three labels, and none is ever "observed":
 * nothing here is runtime telemetry.
 */
export type ClaimBasis =
  | "Verified in source" // read in the cited file at the pinned revision
  | "Authored explanation" // the owner's reading, from the cited story
  | "Modeled"; // an explanation of the rules; nothing is executing

export interface EvidenceLink {
  label: string;
  href: string;
}

export interface InvestigationStep {
  id: string;
  name: string;
  claim: string;
  detail: string[];
  evidence: EvidenceLink[];
}

export type Account = "HARD_SUSPENDED" | "ACTIVE";

export interface ModelSession {
  id: string;
  generation: number;
}

export interface ModelFrame {
  id: string;
  title: string;
  account: Account;
  /** The user's current credential generation in this frame. */
  generation: number;
  sessions: ModelSession[];
  note: string;
}

/** One ordering of events, stepped through frame by frame. */
export interface ModelScenario {
  id: string;
  name: string;
  frames: ModelFrame[];
}

export interface Investigation {
  id: string;
  projectId: RegistryId;
  title: string;
  question: string;
  source: {
    repository: string;
    revision: string;
    revisionNote: string;
    story: EvidenceLink;
    storyReviewed: string;
  };
  steps: InvestigationStep[];
  model: { caption: string; scenarios: ModelScenario[]; lesson: string };
  /** What was run for this investigation. Empty means nothing was. */
  verification: string[];
  limits: string[];
}

/**
 * The refresh rule the model applies, as read at the pinned revision: a
 * blocked account is refused, then the session's generation must equal the
 * user's current one (auth.service.js, refresh). Absent counts as 0.
 */
export function refreshAccepted(
  account: Account,
  userGeneration: number,
  session: ModelSession,
): boolean {
  return account === "ACTIVE" && session.generation === userGeneration;
}

const PROJECT_ID: RegistryId = "aquaveda-v2";

// The repository comes from the registry record, never a second copy, so the
// investigation and the portfolio cannot name different repositories.
const registryRepository = getProject(PROJECT_ID)?.repository;
if (!registryRepository || registryRepository.host !== "GITHUB") {
  throw new Error(
    `${PROJECT_ID} needs a GitHub repository in the registry to source this investigation.`,
  );
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;
const REVISION = "d2dc6d4e5ee83b974076a33ed1e6f28c411dc187";
const at = (path: string, from: number, to?: number): EvidenceLink => ({
  label: `${path.replace(/^server\//, "")} L${from}${to ? `–L${to}` : ""}`,
  href: `${REPOSITORY}/blob/${REVISION}/${path}#L${from}${to ? `-L${to}` : ""}`,
});

const GOVERNANCE = "server/src/services/account-governance.service.js";
const AUTH_SERVICE = "server/src/services/auth.service.js";
const RACE_TESTS = "server/tests/restoration-session-race.test.js";

export const restorationRace: Investigation = {
  id: "aquaveda-restoration-race",
  projectId: PROJECT_ID,
  title: "When a stale worker loses the race",
  question:
    "A suspended account can be restored by four paths at once. How does a worker that lost still avoid deleting the fresh session of the restored user?",
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote: "the merge of pull request #224",
    story: {
      label:
        "AquaVeda #224: When Account Restoration Could Delete a Fresh Session",
      href: "https://github.com/Mystify7777/stories/blob/b7851046466a850708fbe1abe650f1a7d1f7676e/stories/aquaveda-restoration-session-race.md",
    },
    storyReviewed: "23 November 2026",
  },
  steps: [
    {
      id: "paths",
      name: "Four ways in",
      claim:
        "An Admin lift, request-path expiry, login-path expiry and the expiry sweep restore through one function.",
      detail: [
        "Admin lift and expiry both call restoreAccount, in different modes.",
        "The request path calls expireAccountRestrictionIfDue from the auth middleware; login calls expireSuspensionIfDue.",
        "The sweep calls the same expiry function for each due account.",
      ],
      evidence: [
        at(GOVERNANCE, 374, 376),
        at(GOVERNANCE, 452, 454),
        at(GOVERNANCE, 464, 503),
        at("server/src/middleware/auth.js", 145),
        at(AUTH_SERVICE, 282),
      ],
    },
    {
      id: "winner",
      name: "One winner",
      claim:
        "The restoring write is conditional on the account's state and version, so only one caller wins.",
      detail: [
        "The update filter names the expected state and version. A caller that read stale state matches nothing.",
        "An expiry caller that loses returns lifted: false, with no cleanup and no audit event. An Admin caller that loses gets a diagnosed error.",
      ],
      evidence: [at(GOVERNANCE, 394, 412)],
    },
    {
      id: "generation",
      name: "Bump the generation",
      claim:
        "Restoring a suspension raises the user's credential generation in the same write.",
      detail: [
        "The suspension configuration sets bumpsCredentialGeneration; the mute configuration does not.",
        "The bump rides in the same $inc as the version counter, so there is no moment when the account is active and old credentials are still valid.",
      ],
      evidence: [
        at(GOVERNANCE, 80, 86),
        at(GOVERNANCE, 140, 150),
        at(GOVERNANCE, 399, 405),
      ],
    },
    {
      id: "check",
      name: "Check the generation",
      claim:
        "A credential is accepted only when its generation equals the user's current one.",
      detail: [
        "Refresh compares the session's stored generation with the user's.",
        "Access tokens carry the generation and are compared in the auth middleware.",
        "A session stores the generation only when it is non-zero, so older records need no migration.",
      ],
      evidence: [
        at(AUTH_SERVICE, 433, 440),
        at("server/src/middleware/auth.js", 110, 118),
        at("server/src/models/Session.js", 73, 84),
        at(AUTH_SERVICE, 117),
      ],
    },
    {
      id: "cleanup",
      name: "Bound the cleanup",
      claim:
        "Cleanup is the winner's job, limited to older generations, and failing it does not undo the restoration.",
      detail: [
        "Only the caller whose update succeeded deletes sessions, up to the generation it restored.",
        "The winner awaits cleanup before the restoration returns, so when cleanup succeeds the old sessions are already gone when the lift completes.",
        "Cleanup catches its own errors and logs them; if it fails, the restoration still stands.",
        "purgeStaleSessions removes sessions older than the current generation and can run again safely; login runs it when the generation is above zero.",
      ],
      evidence: [
        at(GOVERNANCE, 153, 173),
        at(GOVERNANCE, 414, 418),
        at(GOVERNANCE, 176, 187),
        at(AUTH_SERVICE, 317, 326),
      ],
    },
    {
      id: "tests",
      name: "Pin the interleavings",
      claim:
        "The race tests force each ordering with barriers on the service's hook points, not with sleeps.",
      detail: [
        "The file's header says every interleaving is forced with explicit barriers, with no timing sleeps.",
        "Cases include a stale expiry worker against an Admin lift, concurrent workers, expiry against login, a failed cleanup, and unchanged MUTE behaviour.",
        "These are test definitions at the pinned revision. Whether they pass was not checked for this investigation.",
      ],
      evidence: [
        at(RACE_TESTS, 27, 32),
        at(RACE_TESTS, 156, 160),
        at(RACE_TESTS, 295, 310),
        at(RACE_TESTS, 387, 390),
      ],
    },
  ],
  model: {
    caption:
      "Two orderings, stepped through. Account state, generation, the winner-awaits-cleanup rule and the refresh rule come from the source above; the interleaving is the scenario the story describes. Nothing is running.",
    scenarios: [
      {
        id: "cleanup-succeeds",
        name: "Cleanup succeeds",
        frames: [
          {
            id: "read",
            title: "A stale worker reads an expired suspension and pauses",
            account: "HARD_SUSPENDED",
            generation: 0,
            sessions: [{ id: "S0", generation: 0 }],
            note: "The worker has read the state. It has not changed anything yet.",
          },
          {
            id: "lift",
            title: "An Admin lift completes",
            account: "ACTIVE",
            generation: 1,
            sessions: [],
            note: "One conditional write restores the account and raises the generation. The winner then awaits cleanup, which removes sessions up to the generation it restored (0). S0 is gone before the lift returns.",
          },
          {
            id: "login",
            title: "The user logs in",
            account: "ACTIVE",
            generation: 1,
            sessions: [{ id: "S1", generation: 1 }],
            note: "The new session is issued at generation 1.",
          },
          {
            id: "resume",
            title: "The stale worker resumes",
            account: "ACTIVE",
            generation: 1,
            sessions: [{ id: "S1", generation: 1 }],
            note: "Its conditional update no longer matches. It reports lifted: false and does no cleanup, so S1 is untouched.",
          },
        ],
      },
      {
        id: "cleanup-fails",
        name: "Cleanup fails",
        frames: [
          {
            id: "read",
            title: "The suspended account holds one session",
            account: "HARD_SUSPENDED",
            generation: 0,
            sessions: [{ id: "S0", generation: 0 }],
            note: "Same starting point.",
          },
          {
            id: "lift",
            title: "An Admin lift completes, but cleanup throws",
            account: "ACTIVE",
            generation: 1,
            sessions: [{ id: "S0", generation: 0 }],
            note: "The restoration write has already committed. Cleanup catches its own error and logs it, so the lift still succeeds. S0 stays stored but cannot be refreshed.",
          },
          {
            id: "login",
            title: "The user logs in and reconciliation runs",
            account: "ACTIVE",
            generation: 1,
            sessions: [{ id: "S1", generation: 1 }],
            note: "Login runs purgeStaleSessions when the generation is above zero. It removes sessions below the current generation; S1 is at the current one and stays. An explicit purge does the same.",
          },
        ],
      },
    ],
    lesson:
      "The story's point, in short: when cleanup can race with a state change, tie credentials and destructive side effects to an explicit generation, so a stale worker can lose without being able to do harm.",
  },
  verification: [],
  limits: [
    "No tests were run for this investigation. The test file exists at the pinned revision; its results are not claimed.",
    "The story describes an unsafe ordering that motivated the design. The revision before the merge has no restoration-time session cleanup, so there is no before-and-after code to compare.",
    "A code comment at this revision says the expiry sweeps are not scheduled yet.",
    "Governance state and audit events are separate writes. Atomicity between them is not delivered here and is tracked as #204 in the repository's own documents.",
    "If cleanup fails, stale session documents can remain stored until reconciliation or their TTL. They cannot be used.",
  ],
};

export const INVESTIGATIONS: readonly Investigation[] = [restorationRace];

export const investigationsFor = (projectId: RegistryId): Investigation[] =>
  INVESTIGATIONS.filter((item) => item.projectId === projectId);
