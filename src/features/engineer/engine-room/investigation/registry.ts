import type { RegistryId } from "@/data/registry/types";
import { restorationRace } from "./content/aquaveda-restoration-race";
import { cybershieldTrustscanConfidence } from "./content/cybershield-trustscan-confidence";
import { halotaskQueuePromise } from "./content/halotask-queue-promise";
import { mystifyVisitorState } from "./content/mystify-visitor-state";
import { shopstockStockProjection } from "./content/shopstock-stock-projection";
import { stocksphereTransfer } from "./content/stocksphere-transfer";
import type { Investigation } from "./types";

export const INVESTIGATIONS: readonly Investigation[] = [
  halotaskQueuePromise,
  restorationRace,
  cybershieldTrustscanConfidence,
  shopstockStockProjection,
  stocksphereTransfer,
  mystifyVisitorState,
];

export const investigationsFor = (projectId: RegistryId): Investigation[] =>
  INVESTIGATIONS.filter((item) => item.projectId === projectId);

export {
  restorationRace,
  halotaskQueuePromise,
  cybershieldTrustscanConfidence,
  shopstockStockProjection,
  stocksphereTransfer,
  mystifyVisitorState,
};
