import {
  getConstraintsByProject,
  getObservationsByProject,
  getProject,
  getTradeoffsByProject,
} from "@/data/registry/store";
import type {
  ConstraintRecord,
  ObservationRecord,
  ProjectRecord,
  RegistryId,
  TradeoffRecord,
} from "@/data/registry/types";

/**
 * The registry reads the engine needs. It mirrors the canonical store API
 * (including its project-ownership convention) and exists only so tests can
 * supply fixtures. The engine never reads project content from anywhere else.
 */
export interface ProjectViewSources {
  getProject(id: RegistryId): ProjectRecord | undefined;
  getConstraintsByProject(id: RegistryId): readonly ConstraintRecord[];
  getTradeoffsByProject(id: RegistryId): readonly TradeoffRecord[];
  getObservationsByProject(id: RegistryId): readonly ObservationRecord[];
}

export const registrySources: ProjectViewSources = {
  getProject,
  getConstraintsByProject,
  getTradeoffsByProject,
  getObservationsByProject,
};
