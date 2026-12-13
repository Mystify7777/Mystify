import type { RegistryId } from "@/data/registry/types";
import { restorationRace } from "./content/aquaveda-restoration-race";
import { halotaskQueuePromise } from "./content/halotask-queue-promise";
import type { Investigation } from "./types";

export const INVESTIGATIONS: readonly Investigation[] = [
  halotaskQueuePromise,
  restorationRace,
];

export const investigationsFor = (projectId: RegistryId): Investigation[] =>
  INVESTIGATIONS.filter((item) => item.projectId === projectId);

export { restorationRace, halotaskQueuePromise };
