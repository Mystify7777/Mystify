import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import { aquavedaGovernanceMap } from "./content/aquaveda-governance";
import { cybershieldTrustscanMap } from "./content/cybershield-trustscan";
import { devlensWorkspaceMap } from "./content/devlens-workspace";
import { halotaskOfflineMap } from "./content/halotask-offline";
import { stocksphereBackendMap } from "./content/stocksphere-backend";
import type { ModuleMap, ModuleNode } from "./types";

export const MODULE_MAPS: readonly ModuleMap[] = [
  cybershieldTrustscanMap,
  halotaskOfflineMap,
  stocksphereBackendMap,
  aquavedaGovernanceMap,
  devlensWorkspaceMap,
];

export const moduleMapFor = (projectId: RegistryId): ModuleMap | undefined =>
  MODULE_MAPS.find((item) => item.projectId === projectId);

/** The module's file on GitHub, at the revision the map was read at. */
export function moduleUrl(map: ModuleMap, module: ModuleNode): string {
  const repository = getProject(map.projectId)?.repository;
  if (repository?.host !== "GITHUB") {
    throw new Error(
      `${map.projectId} has no GitHub repository in the registry.`,
    );
  }
  return `https://github.com/${repository.owner}/${repository.repo}/blob/${map.revision}/${[map.folder, module.file].filter(Boolean).join("/")}`;
}
