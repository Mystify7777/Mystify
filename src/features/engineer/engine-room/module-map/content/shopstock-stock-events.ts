import type { ModuleMap } from "../types";

/**
 * The path a stock change takes through ShopStock's frontend: the service, the
 * two repositories it saves through, and the domain code they use. A slice,
 * not a whole folder: it is every file that `services/stockEventService.js`
 * and `data/repositories/stockEventRepository.js` depend on, however deep.
 * Links come from `scripts/module-imports.mjs`, run on a checkout of ShopStock
 * at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> frontend/src --reach \
 *     services/stockEventService.js data/repositories/stockEventRepository.js
 *
 * A link means the file imports the other (type-only imports are not links).
 * The script stops with an error if a dependency lies outside `frontend/src`.
 *
 * Left out: the rest of the frontend (pages, components, the sync drainer,
 * classifications, the other services) and the whole backend. The two
 * repositories also build sync queue entries, but the sync engine that sends
 * them is not part of this slice.
 *
 * Descriptions are written from reading each file at that revision, and follow
 * the comments at the top of each file. Re-run both before changing the
 * revision.
 */
export const shopstockStockEventsMap: ModuleMap = {
  projectId: "shopstock",
  scope: "the stock-event path of the frontend",
  folder: "frontend/src",
  revision: "a88e10ba5cbff030199b967716a89bfa25c7b284",
  modules: [
    {
      id: "service",
      file: "services/stockEventService.js",
      description:
        "Orchestrates a stock change for the UI: reads the product itself, builds the event, computes the new quantity, and passes the repository the quantity it read so a clash is caught.",
    },
    {
      id: "event-repo",
      file: "data/repositories/stockEventRepository.js",
      description:
        "Saves a stock event, the product's new quantity and the sync queue entries in one IndexedDB transaction; a reversal is four writes across the same three tables.",
    },
    {
      id: "product-repo",
      file: "data/repositories/productRepository.js",
      description:
        "Reads and writes products in IndexedDB and queues their sync entries in the same transaction; guards the rule that quantity changes only through stock events.",
    },
    {
      id: "apply",
      file: "domain/stock/applyStockEvent.js",
      description:
        "The one function allowed to compute a product's next quantity from the current quantity and an event; removals are clamped at zero and the event is kept as entered.",
    },
    {
      id: "event-factory",
      file: "domain/stock/stockEventFactory.js",
      description:
        "Builds well-formed add and remove stock events; the purchase date is the caller's, the recorded-at time is always set here.",
    },
    {
      id: "reversal",
      file: "domain/stock/reversal.js",
      description:
        "Builds the compensating event that undoes a stock event and links the two; the 5-second undo and a later historical reversal are the same operation.",
    },
    {
      id: "product-factory",
      file: "domain/product/productFactory.js",
      description:
        "Creates products and applies controlled updates; an update that touches quantity throws, so quantity moves only through stock events.",
    },
    {
      id: "validation",
      file: "domain/product/productValidation.js",
      description:
        "Product identity rule: a name or a photo is enough, neither is invalid; also checks the other invariants a product must keep.",
    },
    {
      id: "cost",
      file: "domain/pricing/costCalculations.js",
      description:
        "Pure projections over stock-addition events: latest cost, average known cost, and how much of the stock has no known cost.",
    },
    {
      id: "ids",
      file: "domain/shared/ids.js",
      description:
        "Generates ids on the device (UUID v4) so a record has its identity before it is saved or synced, with no server needed.",
    },
    {
      id: "dates",
      file: "domain/shared/dates.js",
      description:
        "The domain's one date representation: ISO 8601 strings, with a date-only form for calendar days and a timestamp form for instants.",
    },
  ],
  links: [
    { from: "service", to: "product-factory" },
    { from: "service", to: "event-factory" },
    { from: "service", to: "apply" },
    { from: "service", to: "reversal" },
    { from: "service", to: "cost" },
    { from: "service", to: "product-repo" },
    { from: "event-repo", to: "ids" },
    { from: "event-repo", to: "apply" },
    { from: "event-repo", to: "product-repo" },
    { from: "event-repo", to: "dates" },
    { from: "product-factory", to: "ids" },
    { from: "product-factory", to: "dates" },
    { from: "product-factory", to: "validation" },
    { from: "event-factory", to: "ids" },
    { from: "event-factory", to: "dates" },
    { from: "apply", to: "event-factory" },
    { from: "reversal", to: "ids" },
    { from: "reversal", to: "dates" },
    { from: "reversal", to: "event-factory" },
    { from: "cost", to: "dates" },
    { from: "product-repo", to: "ids" },
    { from: "product-repo", to: "dates" },
    { from: "validation", to: "ids" },
  ],
};
