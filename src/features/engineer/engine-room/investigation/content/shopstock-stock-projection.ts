import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import type { Investigation, InvestigationStep } from "../types";

const PROJECT_ID: RegistryId = "shopstock";

// The repository comes from the registry record, never a second copy, so the
// investigation and the portfolio cannot name different repositories.
const registryRepository = getProject(PROJECT_ID)?.repository;
if (registryRepository?.host !== "GITHUB") {
  throw new Error(
    `${PROJECT_ID} needs a GitHub repository in the registry to source this investigation.`,
  );
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;

/** Claims were read from ShopStock at REVISION. Update the revision only after re-checking them. */
const REVISION = "a88e10ba5cbff030199b967716a89bfa25c7b284";
const REPO = `${REPOSITORY}/blob/${REVISION}`;
const STORY_URL =
  "https://github.com/Mystify7777/stories/blob/8e5c2107860b141e0ab0b097d6c5aec685f1ac45/stories/shopstock/01-a-stock-count-is-a-projection.md";

const frontend = (path: string) => ({
  label: path,
  href: `${REPO}/frontend/src/${path}`,
});

const stages: InvestigationStep[] = [
  {
    id: "record",
    name: "Record the event",
    basis: "Verified in source",
    claim:
      "A stock event records what the person asked for, and carries no delivery state.",
    detail: [
      "The factory builds ADD and REMOVE events; the time the operation was entered is always set by the factory, never taken from the caller.",
      "A removal keeps the amount requested, even if less was on the shelf.",
      "The event has no sync field. Whether it has been sent lives in the sync queue entry.",
    ],
    evidence: [
      frontend("domain/stock/stockEventFactory.js"),
      frontend("domain/stock/stockEventFactory.test.js"),
    ],
  },
  {
    id: "project",
    name: "Project the count",
    basis: "Verified in source",
    claim:
      "One function computes the next quantity, and it also says how much of the event took effect.",
    detail: [
      "An ADD applies in full.",
      "A REMOVE applies the smaller of the amount requested and the amount on hand, so the count stops at zero and the event is left as entered.",
      "The result carries both the next quantity and the applied quantity.",
      "The product page asks the service whether a removal exceeds what is on hand. If it does, it shows a dialog saying only that many units are available and asking whether to remove the larger amount anyway, with Cancel focused first. Only Continue commits the removal, and the confirmation toast reports the applied amount.",
    ],
    evidence: [
      frontend("domain/stock/applyStockEvent.js"),
      frontend("domain/stock/applyStockEvent.test.js"),
      frontend("pages/ProductDetailPage.jsx"),
    ],
  },
  {
    id: "commit",
    name: "Commit together",
    basis: "Verified in source",
    claim:
      "The event, the new quantity and the sync queue entries are written in one IndexedDB transaction, and only if the quantity is still what the service read.",
    detail: [
      "The service reads the product, computes the result, and hands the repository the quantity it read.",
      "Inside the transaction the repository compares it with the stored quantity and throws a consistency error if they differ.",
      "The event row is stored with its applied quantity, and two queue entries are added: one for the event, one for the product.",
      "The repository tests check that a failure at any of the four writes rolls back the rest.",
    ],
    evidence: [
      frontend("services/stockEventService.js"),
      frontend("data/repositories/stockEventRepository.js"),
      frontend("data/repositories/stockEventRepository.test.js"),
    ],
  },
  {
    id: "undo",
    name: "Undo what was applied",
    basis: "Verified in source",
    claim:
      "A reversal restores the amount that was applied, not the amount that was requested.",
    detail: [
      "The reversal is a new, opposite event that points back at the original; the original's only change is a pointer to its reversal.",
      "The applied quantity is read from the stored event row, because the event itself only records the request.",
      "The repository re-checks inside the transaction that the event has not been reversed already.",
      "If later changes mean the product no longer has enough to take a reversal off, the service refuses it instead of clamping it.",
    ],
    evidence: [
      frontend("domain/stock/reversal.js"),
      frontend("domain/stock/reversal.test.js"),
      frontend("services/stockEventService.js"),
    ],
  },
  {
    id: "send",
    name: "Keep delivery apart",
    basis: "Verified in source",
    claim:
      "Delivery state belongs to the queue entry; the event keeps only what happened.",
    detail: [
      "A queue entry starts as pending with zero attempts and holds a copy of the event with two extra fields.",
      "Those fields are the applied quantity and the quantity the operation was committed against; a retry resends the same stored values.",
      "The sync request builder removes the applied quantity before sending, because the server works it out itself.",
    ],
    evidence: [
      frontend("data/repositories/stockEventRepository.js"),
      frontend("data/sync/syncRequest.js"),
    ],
  },
  {
    id: "replay",
    name: "Replay from the history",
    basis: "Verified in source",
    claim:
      "A full replay of a product's events exists, but nothing in the app calls it yet.",
    detail: [
      "It starts from zero, never from the stored quantity, and applies each event with the same function as above.",
      "It preserves the supplied event order and does not sort. Because removals clamp at zero, the result depends on that order, so the caller is responsible for supplying a canonical order. No runtime caller currently does so.",
      "Searching the frontend and backend source finds no caller outside its own file and its test.",
      "So the claim that the history is authoritative is built into the model; no running path corrects a drifted count with it today.",
    ],
    evidence: [
      frontend("domain/stock/recomputeQuantityFromEvents.js"),
      frontend("domain/stock/recomputeQuantityFromEvents.test.js"),
    ],
  },
];

const limits = [
  "The replay function is not wired into any runtime path, so no running code resolves a mismatch in favour of the event history today.",
  "Replay preserves the supplied event order and does not sort events. Since removals clamp at zero, the result depends on that order. The caller is responsible for supplying canonical order; no runtime caller currently does so.",
  "The owner's story says inbound reconciliation after sync is still an open investigation item (issue #39); this investigation does not cover it.",
  "Only the frontend was read. The backend's handling of the same events, including its own idempotency check, was not examined.",
  "The scenarios use small invented numbers to show the rules. They are not recorded data.",
  "No deployed service was exercised for this investigation.",
];

const verification = [
  "Frontend tests for the stock domain, the stock event repository, the stock event service and the product detail page: 447 passed in 12 files.",
];

export const shopstockStockProjection: Investigation = {
  id: "shopstock-stock-projection",
  projectId: PROJECT_ID,
  title: "A stock count is a projection",
  question:
    "ShopStock shows one number per product. What makes it safe to treat as a projection of the stock history?",
  views: { walkthrough: "Stock path", model: "Cases" },
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote:
      "the revision these claims were read against; the story's own evidence links point at revision 6b271e1",
    story: {
      label: "ShopStock, chapter 1: A Stock Count Is a Projection",
      href: STORY_URL,
    },
  },
  steps: stages,
  model: {
    caption:
      "Pick a case and step through it. An explanatory model of the source rules with invented numbers: nothing is running.",
    scenarios: [
      {
        id: "over-removal",
        name: "Remove more than is there, then undo",
        frames: [
          {
            id: "start",
            title: "Five on the shelf",
            facts: [
              { label: "Product quantity", value: "5" },
              { label: "Stock events", value: "none yet" },
            ],
            note: "The count is 5 and nothing has been removed.",
          },
          {
            id: "remove",
            title: "Remove 8 and confirm the warning",
            facts: [
              { label: "Product quantity", value: "0" },
              { label: "Requested", value: "8" },
              { label: "Applied", value: "5" },
            ],
            lists: [
              {
                label: "Events",
                emptyText: "None",
                items: [{ id: "e1", text: "REMOVE 8, as the person asked" }],
              },
            ],
            note: "The page warns that only 5 are available; after Continue, the count is clamped at zero. The event still says 8, and the applied 5 is stored beside it.",
          },
          {
            id: "undo",
            title: "Undo the removal",
            facts: [
              { label: "Product quantity", value: "5" },
              { label: "Reversal quantity", value: "5" },
            ],
            lists: [
              {
                label: "Events",
                emptyText: "None",
                items: [
                  { id: "e1", text: "REMOVE 8, now marked as reversed" },
                  { id: "e2", text: "ADD 5, a reversal of the first" },
                ],
              },
            ],
            note: "The undo restores the 5 that left the shelf. Restoring the requested 8 would have produced 8 units from 5.",
          },
        ],
      },
      {
        id: "stale-read",
        name: "Two screens, one quantity",
        frames: [
          {
            id: "both-read",
            title: "Both screens read 5",
            facts: [
              { label: "Product quantity", value: "5" },
              { label: "Screen A expects", value: "5" },
              { label: "Screen B expects", value: "5" },
            ],
            note: "Each service call reads the product on its own and keeps the quantity it saw.",
          },
          {
            id: "a-commits",
            title: "A removes 2 and commits",
            facts: [
              { label: "Product quantity", value: "3" },
              { label: "Writes", value: "event, quantity, two queue entries" },
            ],
            note: "A's expected quantity matched the stored 5, so the transaction went through.",
          },
          {
            id: "b-refused",
            title: "B tries to add 4; commit is rejected",
            facts: [
              { label: "Product quantity", value: "3 (unchanged)" },
              { label: "Writes", value: "none" },
              { label: "Result", value: "consistency error" },
            ],
            note: "B expected 5 but the stored quantity is 3, so the transaction throws and nothing is written. B has to read again.",
          },
        ],
      },
      {
        id: "blocked-undo",
        name: "Undo after the stock has gone",
        frames: [
          {
            id: "after",
            title: "An addition of 10, then a removal of 8",
            facts: [
              { label: "Product quantity", value: "2" },
              { label: "Add to undo", value: "10" },
            ],
            note: "The person now wants to undo the addition of 10.",
          },
          {
            id: "blocked",
            title: "The reversal is refused",
            facts: [
              { label: "Reversal would remove", value: "10" },
              { label: "On hand", value: "2" },
              { label: "Result", value: "refused as a validation error" },
            ],
            note: "Reversing an ADD is a REMOVE. Because the product has only 2, the service blocks it before any write rather than clamping it into a partial undo that looks complete.",
          },
        ],
      },
    ],
    lesson:
      "The event history owns what the stock means; the stored quantity is a convenience kept for fast reads and can be recomputed.",
  },
  verification: { ranOn: "20 December 2026", lines: verification },
  limits,
};
