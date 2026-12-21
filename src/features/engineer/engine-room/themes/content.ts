import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import { restorationRace } from "../investigation/content/aquaveda-restoration-race";
import { halotaskQueuePromise } from "../investigation/content/halotask-queue-promise";
import type { Investigation } from "../investigation/types";
import type { Theme, ThemeExample } from "./types";

const STORIES =
  "https://github.com/Mystify7777/stories/blob/c0f8b5744fa02f9615009f9eaf0a81b1862b41f2/stories";

const story = (path: string, label: string) => ({
  label,
  href: `${STORIES}/${path}`,
});

// The repository comes from the registry record, never a second copy.
const repositoryOf = (projectId: RegistryId) => {
  const repository = getProject(projectId)?.repository;
  if (repository?.host !== "GITHUB") {
    throw new Error(`${projectId} needs a GitHub repository in the registry.`);
  }
  return `https://github.com/${repository.owner}/${repository.repo}`;
};

/** Evidence links into one project at one revision: `[path, from, to]`. */
const source = (
  projectId: RegistryId,
  revision: string,
  files: [path: string, from: number, to: number][],
) => ({
  revision,
  evidence: files.map(([path, from, to]) => ({
    label: `${path} L${from}–L${to}`,
    href: `${repositoryOf(projectId)}/blob/${revision}/${path}#L${from}-L${to}`,
  })),
});

/** An example that rests on an existing investigation reuses its evidence. */
const fromInvestigation = (investigation: Investigation, stepId: string) => ({
  projectId: investigation.projectId,
  investigationId: investigation.id,
  revision: investigation.source.revision,
  story: investigation.source.story,
  evidence: investigation.steps.find((step) => step.id === stepId)!.evidence,
});

const theme = (
  id: string,
  body: Omit<Theme, "id" | "examples"> & {
    examples: Omit<ThemeExample, "id">[];
  },
): Theme => ({
  ...body,
  id,
  examples: body.examples.map((example) => ({
    ...example,
    id: `${id}/${example.projectId}`,
  })),
});

const HALOTASK_REVISION = "42c5f014bc2c93488573a107cd1f0caa3e3e0e73";
const AQUAVEDA_REVISION = "8ad5b6697ac0534a4cc146a9017b98820c354d9d";
const CYBERSHIELD_REVISION = "a599a1a6a23c44d79f9d258b90e2ec5f312169c3";
const DEVLENS_REVISION = "6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d";
const SHOPSTOCK_REVISION = "5197e93b2473ed2893b1cfe6f0703194f0a51f76";
const STOCKSPHERE_REVISION = "12a9d850567648a65895bac250ed6d7bb96973c2";

export const THEMES: readonly Theme[] = [
  theme("repeated-and-stale-work", {
    question: "What happens when a change arrives twice, or late?",
    context:
      "A response can be lost after the server has committed, and a worker can act on state that has since moved on.",
    principle:
      "Give each change or credential an identity the server can check before it acts again.",
    reasoning:
      "A client cannot tell a lost response from a lost request, and a paused worker cannot tell that it is stale. Each project puts the deciding check where the write happens.",
    examples: [
      {
        ...fromInvestigation(halotaskQueuePromise, "send"),
        heading: "A queued change is safe to send again",
        difference:
          "The repeat is expected: an offline queue resends, so each kind of change has its own retry key.",
        points: [
          "A mutation ID is stored before anything is sent.",
          "The server recognises a retried create, update or completion. Deleting an already missing task counts as success.",
        ],
        limits: [
          "Update retries are recognised only within the last 25 applied updates of a task.",
        ],
      },
      {
        projectId: "shopstock",
        heading: "A stock movement is applied once",
        difference:
          "The repeat would change a quantity, so the event's ID is checked first, inside the same transaction as the write.",
        points: [
          "If the event ID already exists for this owner, the stored event is returned and nothing changes.",
          "Otherwise the event and the product quantity are written in one transaction.",
          "A unique index stops one event from being reversed twice.",
        ],
        ...source("shopstock", SHOPSTOCK_REVISION, [
          ["backend/src/services/stockEventService.js", 168, 179],
          ["backend/src/services/stockEventService.js", 230, 300],
          ["backend/src/models/stockEventModel.js", 57, 60],
        ]),
        story: story(
          "shopstock/02-a-retry-must-not-move-stock-twice.md",
          "ShopStock, chapter 2: A Retry Must Not Move Stock Twice",
        ),
        limits: [
          "The chapter describes a stale expected quantity as something to reject. At this revision the server's commit order decides, and a stale value alone is not a conflict.",
        ],
      },
      {
        ...fromInvestigation(restorationRace, "check"),
        heading: "A stale worker loses without doing harm",
        difference:
          "Nothing is resent. Several paths race to restore one account, so credentials carry a generation and cleanup is bounded by it.",
        points: [
          "The restoring write is conditional, so one caller wins.",
          "Restoring a suspension raises the credential generation, and a credential is accepted only at the current one.",
        ],
        limits: ["The race tests were read, not run."],
      },
    ],
    lessons: [
      "The key differs with the risk: a mutation ID for a resend, an event ID for stock, a generation for a credential.",
    ],
    gaps: [
      "None of these sources records a duplicate or stale write happening to real users.",
      "No deployed service was exercised.",
    ],
  }),
  theme("untrusted-input", {
    question: "What must be true before outside input can act?",
    context:
      "Some input does more than get displayed: it directs a server to make requests, or becomes part of recorded history.",
    principle: "Check the whole input before the first side effect.",
    reasoning:
      "Syntax alone does not say whether acting on input is safe, and checking while acting can leave half of it done.",
    examples: [
      {
        projectId: "cybershield",
        heading: "A submitted URL is an outbound request",
        difference:
          "The risk is where the server connects, so the check covers the resolved addresses and every redirect.",
        points: [
          "The target is validated before a scan job is created.",
          "A hostname is refused if any address it resolves to is not public.",
          "Redirect destinations are validated again, up to five of them, and the header request connects to the validated address.",
        ],
        ...source("cybershield", CYBERSHIELD_REVISION, [
          ["server/src/controllers/trustScanController.js", 98, 138],
          ["server/src/services/trustscan/urlUtils.js", 197, 222],
          ["server/src/services/trustscan/headerSignal.js", 93, 108],
        ]),
        story: story(
          "cybershield/18-a-url-is-an-outbound-network-request.md",
          "CyberShield, chapter 18: A URL Is an Outbound Network Request",
        ),
        limits: [
          "Concurrency and deadline limits are per process, not shared between replicas.",
          "The records show hardening work. They do not show that the service was ever exploited.",
        ],
      },
      {
        projectId: "devlens",
        heading: "An imported session is all or nothing",
        difference:
          "The risk is corrupted history, so every event is validated before the store is touched.",
        points: [
          "Import requires an empty store and refuses a batch larger than its capacity.",
          "Every event is checked, including duplicate IDs, before any is added.",
          "Accepted events are frozen, then added in one call.",
        ],
        ...source("devlens", DEVLENS_REVISION, [
          ["packages/panel/src/import.ts", 317, 355],
          ["packages/panel/src/import.ts", 411, 423],
        ]),
        story: story(
          "devlens/08-importing-a-session-means-accepting-untrusted-history.md",
          "DevLens, chapter 8: Importing a Session",
        ),
        limits: [
          "The all-or-nothing guarantee covers validation failures, not an error thrown by a store subscriber afterwards.",
        ],
      },
    ],
    lessons: [
      "What counts as valid depends on what the input can cause: a network connection in one case, a stored record in the other.",
    ],
    gaps: [
      "No tests were run for these two examples.",
      "Neither is evidence of an independent security review.",
    ],
  }),
  theme("observing-without-owning", {
    question: "Does watching the work change it?",
    context:
      "A status page or a debugging panel reads something that is still happening. If the reader also drives it, the work depends on who is looking.",
    principle:
      "Keep the code that does or captures work apart from its readers.",
    reasoning:
      "Separate ownership gives the work one place to run or enter, so a reader can come and go.",
    examples: [
      {
        projectId: "cybershield",
        heading: "Polling a scan does not run it",
        difference:
          "The separation is between an HTTP read and a background worker that changes stored state.",
        points: [
          "The status request reads the job and its report, and writes nothing.",
          "A worker claims a job in one conditional update and marks it completed only while holding that claim.",
        ],
        ...source("cybershield", CYBERSHIELD_REVISION, [
          ["server/src/controllers/trustScanController.js", 159, 185],
          ["server/src/services/trustscan/trustScanWorker.js", 74, 100],
          ["server/src/services/trustscan/trustScanWorker.js", 134, 155],
        ]),
        story: story(
          "cybershield/19-polling-should-not-own-the-work.md",
          "CyberShield, chapter 19: Polling Should Not Own the Work",
        ),
        limits: [
          "The worker runs inside the backend process. It is not a distributed queue.",
        ],
      },
      {
        projectId: "devlens",
        heading: "The store does not know where events come from",
        difference:
          "The separation is inside one browser library: dispatch, retention and display are different parts.",
        points: [
          "The store is wired to the event bus by a separate connector.",
          "Because of that, imported events can enter the store without passing through the bus.",
        ],
        ...source("devlens", DEVLENS_REVISION, [
          ["packages/core/src/store-bus-connector.ts", 8, 23],
          ["packages/core/src/store.ts", 20, 30],
        ]),
        story: story(
          "devlens/03-the-eventbus-is-not-the-eventstore.md",
          "DevLens, chapter 3: The EventBus Is Not the EventStore",
        ),
        limits: [
          "The panel is not read-only: it can clear the store and import into an empty one.",
        ],
      },
    ],
    lessons: [
      "The boundary can sit between processes or between objects. In both, the reader is not what makes the work happen.",
    ],
    gaps: [
      "Neither source measures what observation costs the observed system.",
      "This does not cover logging, metrics or tracing of a running service.",
    ],
  }),
  theme("honest-waiting", {
    question: "What can a client honestly say while it waits?",
    context:
      "A hosted backend may be asleep or slow. The browser sees a pending request, not the reason.",
    principle:
      "Let time change the explanation; let only an answer declare the service ready.",
    reasoning:
      "The four projects spend different amounts of machinery on this. More is justified only when readiness itself matters to the person.",
    examples: [
      {
        projectId: "aquaveda-v2",
        heading: "Explain one slow request",
        difference: "No health check. The real data request drives the screen.",
        points: [
          "After 3 seconds pending, the loading view changes to a waking-up message.",
          "The API client abandons the request after 15 seconds by default.",
        ],
        ...source("aquaveda-v2", AQUAVEDA_REVISION, [
          ["src/hooks/use-api-wake-up-state.ts", 3, 36],
          ["src/lib/api/client.ts", 46, 49],
          ["src/components/landing/landing-map-preview.tsx", 19, 44],
        ]),
        story: story(
          "cold-start-handling-comparison.md",
          "Cold-start comparison",
        ),
        limits: ["This covers the landing map preview only."],
      },
      {
        projectId: "halotask",
        heading: "Probe until the backend answers",
        difference:
          "A readiness check with its own contract, run before sign-in.",
        points: [
          "Only a healthy answer marks the backend ready.",
          "An unhealthy answer is told apart from no answer; three unhealthy answers in a row end the wait.",
          "The wake budget is 90 seconds.",
        ],
        ...source("halotask", HALOTASK_REVISION, [
          ["halotasks-client/src/services/healthService.ts", 28, 45],
          ["halotasks-client/src/hooks/useBackendReadiness.ts", 25, 34],
          ["halotasks-client/src/hooks/useBackendReadiness.ts", 100, 130],
        ]),
        story: story(
          "cold-start-handling-comparison.md",
          "Cold-start comparison",
        ),
        limits: ["More states and timers to test than the other three."],
      },
      {
        projectId: "cybershield",
        heading: "Warm the services at startup",
        difference:
          "Two services are contacted before they are needed, and the outcome is not read.",
        points: [
          "The API health route and the AI service are requested when the app starts, each for at most 15 seconds.",
          "A full-screen overlay waits for both to settle. Failures are ignored.",
        ],
        ...source("cybershield", CYBERSHIELD_REVISION, [
          ["client/src/App.jsx", 7, 45],
        ]),
        story: story(
          "cold-start-handling-comparison.md",
          "Cold-start comparison",
        ),
        limits: [
          "The requests use no-cors, so the browser cannot tell whether either service is ready.",
        ],
      },
      {
        projectId: "stocksphere",
        heading: "Check once, then again on submit",
        difference:
          "A health check with no sustained polling, and a manual retry.",
        points: [
          "The sign-in screen checks health when it opens, with an 8-second limit.",
          "Submitting before the server is ready checks once more, then attempts sign-in either way.",
        ],
        ...source("stocksphere", STOCKSPHERE_REVISION, [
          ["frontend/src/App.jsx", 49, 98],
          ["frontend/src/App.jsx", 138, 170],
        ]),
        story: {
          label: "The Server That Sleeps",
          href: "https://github.com/Mystify7777/stories/blob/29f4ac76a157bc233aeda3ffca60ddd285bca714/stories/stocksphere/09-the-server-that-sleeps.md",
        },
        limits: [
          "One 8-second check is shorter than the wait its own message mentions.",
        ],
      },
    ],
    lessons: [
      "Start with the smallest model that answers the question in front of the person. Add a readiness contract when the product needs one.",
    ],
    gaps: [
      "No wake times were measured and no user outcome is recorded.",
      "No deployed service was exercised.",
    ],
  }),
];

export const getTheme = (id: string) => THEMES.find((item) => item.id === id);

export const themesFor = (projectId: RegistryId): Theme[] =>
  THEMES.filter((item) =>
    item.examples.some((example) => example.projectId === projectId),
  );
