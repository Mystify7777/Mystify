import { getProject } from "@/data/registry/store";
import type { Investigation, InvestigationStep, ModelFrame } from "../types";

const PROJECT_ID = "stocksphere";
const registryRepository = getProject(PROJECT_ID)?.repository;
if (registryRepository?.host !== "GITHUB") {
  throw new Error("StockSphere needs a GitHub repository in the registry.");
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;
const REVISION = "12a9d850567648a65895bac250ed6d7bb96973c2";
const SOURCE = `${REPOSITORY}/blob/${REVISION}/backend`;
const TEST = {
  label: "StockTransferServiceTest.java",
  href: `${SOURCE}/src/test/java/com/stocksphere/stocktransfer/service/StockTransferServiceTest.java`,
};
const java = (path: string) => ({
  label: path.split("/").at(-1)!,
  href: `${SOURCE}/src/main/java/com/stocksphere/${path}`,
});
const transfer = java("stocktransfer/service/StockTransferService.java");
const shops = java("shop/repository/ShopRepository.java");
const products = java("product/repository/ProductRepository.java");
const movements = java("stockmovement/service/StockMovementService.java");

const steps: InvestigationStep[] = [
  {
    id: "request",
    name: "Identify the caller",
    basis: "Verified in source",
    claim: "The transfer begins with the authenticated owner's identity.",
    detail: [
      "The controller passes authentication.getName() and the validated request to the service.",
      "The service rejects a quantity below one or a transfer between identical shops before making changes.",
    ],
    evidence: [
      java("stocktransfer/controller/StockTransferController.java"),
      java("stocktransfer/dto/CreateStockTransferRequest.java"),
      transfer,
    ],
  },
  {
    id: "ownership",
    name: "Check both shops",
    basis: "Verified in source",
    claim: "Both shops and the source product must belong to the caller.",
    detail: [
      "The service looks up each shop using its ID and owner email.",
      "It then looks up the source product using its ID, source shop ID and owner email. A failed lookup raises an error before writes begin.",
    ],
    evidence: [transfer, shops, products, TEST],
  },
  {
    id: "destination",
    name: "Choose the destination product",
    basis: "Verified in source",
    claim: "The destination lookup reuses a matching SKU or creates a copy.",
    detail: [
      "The service first rejects insufficient source stock. Then it searches by destination shop ID and SKU.",
      "That lookup relies on the preceding shop ownership check. A new destination starts at zero and copies the source product's metadata.",
      "The product schema indexes SKU without enforcing uniqueness within a shop, so duplicate SKUs can break this assumption.",
    ],
    evidence: [transfer, products, java("product/entity/Product.java")],
  },
  {
    id: "quantities",
    name: "Move the quantity",
    basis: "Verified in source",
    claim:
      "The same quantity is subtracted at the source and added at the destination.",
    detail: [
      "The service updates both stock counts and the active or out-of-stock status, then saves both products.",
      "There is no explicit stock locking or entity version check in this path. Concurrent transfers remain a separate engineering question.",
    ],
    evidence: [transfer, products, java("product/entity/Product.java")],
  },
  {
    id: "history",
    name: "Record paired movements",
    basis: "Verified in source",
    claim:
      "Two movement rows describe the transfer within the same service transaction.",
    detail: [
      "TRANSFER_OUT and TRANSFER_IN record the before and after quantities, product and shop identifiers, actor and reason.",
      "The recording method computes each delta from its two quantities. The transaction covers both product saves and both movement writes.",
      "The response includes the two resulting quantities. Movement reads check shop ownership before querying the ledger.",
    ],
    evidence: [
      transfer,
      movements,
      java("stockmovement/entity/StockMovement.java"),
    ],
  },
];

function frame(
  id: string,
  title: string,
  source: number,
  destination: string,
  movementRows: string,
  note: string,
): ModelFrame {
  return {
    id,
    title,
    facts: [
      { label: "Source quantity", value: String(source) },
      { label: "Destination quantity", value: destination },
      { label: "Movement rows", value: movementRows },
    ],
    note,
  };
}

export const stocksphereTransfer: Investigation = {
  id: "stocksphere-transfer",
  projectId: PROJECT_ID,
  title: "Two shops, one stock transfer",
  question:
    "How does stock move between shops while respecting the owner's boundary and preserving its history?",
  views: { walkthrough: "Transfer path", model: "Transfer cases" },
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote:
      "source revision reviewed by the StockSphere engineering book",
    story: {
      label: "Chapter 6 · A Transfer Is Two Rows and One Transaction",
      href: "https://github.com/Mystify7777/stories/blob/29f4ac76a157bc233aeda3ffca60ddd285bca714/stories/stocksphere/06-a-transfer-is-two-rows-and-one-transaction.md",
    },
  },
  steps,
  model: {
    caption:
      "Illustrative stock counts based on the transfer service and its test cases. These examples make no changes to any shop.",
    scenarios: [
      {
        id: "new-destination",
        name: "New destination SKU",
        frames: [
          frame(
            "before",
            "Transfer 10 units",
            50,
            "No matching SKU",
            "0",
            "Both shops belong to the caller.",
          ),
          frame(
            "after",
            "Create the destination and record both movements",
            40,
            "10",
            "2",
            "The source decreases by 10, the destination increases by 10, and the total remains 50.",
          ),
        ],
      },
      {
        id: "existing-destination",
        name: "Existing destination SKU",
        frames: [
          frame(
            "before",
            "Transfer 9 units",
            50,
            "7",
            "0",
            "The destination already has the matching SKU.",
          ),
          frame(
            "after",
            "Update the existing product",
            41,
            "16",
            "2",
            "The same destination product receives 9 units. Total quantity remains 57.",
          ),
        ],
      },
      {
        id: "insufficient",
        name: "Insufficient stock",
        frames: [
          frame(
            "rejected",
            "Insufficient stock",
            5,
            "No change",
            "0",
            "A request for 6 units fails the availability check before writes.",
          ),
        ],
      },
      {
        id: "same-shop",
        name: "Same shop",
        frames: [
          frame(
            "rejected",
            "Source and destination shop cannot be same",
            5,
            "Same shop",
            "0",
            "A request targeting the source shop fails before the shop lookups.",
          ),
        ],
      },
      {
        id: "foreign-shop",
        name: "Destination belongs to another owner",
        frames: [
          frame(
            "rejected",
            "Destination shop not found or access denied",
            20,
            "Access denied",
            "0",
            "The owner-scoped destination query fails before any product or movement write.",
          ),
        ],
      },
    ],
    lesson:
      "Validate both ownership and quantity before writing. Record the stock changes and their movement history together.",
  },
  verification: {
    ranOn: "21 December 2026",
    lines: [
      "StockTransferServiceTest at revision 12a9d85: five tests passed, zero failures, errors or skips, using Maven and the in-memory H2 test database.",
    ],
  },
  limits: [
    "The five source tests use H2 in MySQL compatibility mode and cover new and existing destination products, insufficient stock, identical shops and a foreign destination shop.",
    "The rejection tests check that no movements were written. They do not inject a failure midway through the transaction or test concurrent stock transfers.",
    "Other product writes use separate product and ledger operations, and SKU uniqueness is not enforced per shop.",
    "The displayed scenarios are illustrative. The reported test result comes from the separate backend test run.",
    "Production database behavior and live deployment were outside the investigation.",
  ],
};
