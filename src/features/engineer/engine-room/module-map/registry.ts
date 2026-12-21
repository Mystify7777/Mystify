import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import { aquavedaGovernanceMap } from "./content/aquaveda-governance";
import { cybershieldTrustscanMap } from "./content/cybershield-trustscan";
import { devlensPanelMap } from "./content/devlens-panel";
import { devlensWorkspaceMap } from "./content/devlens-workspace";
import { halotaskOfflineMap } from "./content/halotask-offline";
import { mystifyShellMap } from "./content/mystify-shell";
import { shopstockStockEventsMap } from "./content/shopstock-stock-events";
import { stocksphereBackendMap } from "./content/stocksphere-backend";
import type { ModuleMap, ModuleNode } from "./types";

export const MODULE_MAPS: readonly ModuleMap[] = [
  cybershieldTrustscanMap,
  halotaskOfflineMap,
  stocksphereBackendMap,
  aquavedaGovernanceMap,
  devlensWorkspaceMap,
  devlensPanelMap,
  mystifyShellMap,
  shopstockStockEventsMap,
];

/** A project's maps; the first is its overview, the rest drill into a part. */
export const moduleMapsFor = (projectId: RegistryId): ModuleMap[] =>
  MODULE_MAPS.filter((item) => item.projectId === projectId);

export const moduleMapFor = (projectId: RegistryId): ModuleMap | undefined =>
  moduleMapsFor(projectId)[0];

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

/**
 * The modules whose files the given GitHub links point at, whatever revision
 * they name. A link counts only when its path, without the line anchor, is the
 * module's path; anything else (an issue, a story) cites no module.
 */
export function citedModuleIds(map: ModuleMap, hrefs: string[]): Set<string> {
  const paths = new Set(
    hrefs
      .map((href) => href.match(/\/blob\/[^/]+\/([^#?]+)/)?.[1])
      .filter((path): path is string => !!path),
  );
  return new Set(
    map.modules
      .filter((item) =>
        paths.has([map.folder, item.file].filter(Boolean).join("/")),
      )
      .map((item) => item.id),
  );
}
