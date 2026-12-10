import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import { LabApp } from "@/features/lab/lab-app";

/**
 * The Lab App's registration. Not mounted yet: append it to
 * `createAppRegistry([...])` when the shell adopts the registry (ADR-0001).
 *
 * It accepts project targets: the Lab resolves the project against the
 * registry and shows its state, lineage and depth for the current mode. Other
 * kinds are rejected by the launcher rather than dropped.
 */
export const labApp = defineApp({
  id: "lab",
  title: "Lab",
  description:
    "Active, deferred, planned and experimental work, with state taken from the registry.",
  keywords: ["experiments", "active", "in progress", "roadmap", "development"],
  access: SHARED_APP_ACCESS,
  accepts: ["project"],
  component: LabApp,
});
