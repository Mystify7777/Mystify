import type { AppIntent } from "@/components/shell/apps/contract";
import type { EngineRoomSources, Level } from "./model";
import type { Place } from "./navigation";

/** The registry kinds this app can be pointed at. Anything else is not accepted. */
export const ENGINE_ROOM_ACCEPTS = [
  "project",
  "constraint",
  "tradeoff",
  "observation",
] as const;

/**
 * Where an intent lands, or null when it names nothing in the registry.
 * Ownership is whatever the store says, so no id format is parsed here.
 */
export function placeForIntent(
  intent: AppIntent | null,
  sources: EngineRoomSources,
): { place: Place; exact: boolean } | null {
  const target = intent?.target;
  if (!target) return null;
  const owns = (level: Level, has: (projectId: string) => boolean) => {
    const owner = sources.getProjects().find((project) => has(project.id));
    return owner
      ? { place: { projectId: owner.id, level }, exact: true }
      : null;
  };
  switch (target.kind) {
    case "project":
      return sources.getProject(target.id)
        ? { place: { projectId: target.id, level: "Structure" }, exact: false }
        : null;
    case "tradeoff":
      return owns("Tradeoffs", (id) =>
        sources.getTradeoffsByProject(id).some((item) => item.id === target.id),
      );
    case "constraint":
      return owns("Constraints", (id) =>
        sources
          .getConstraintsByProject(id)
          .some((item) => item.id === target.id),
      );
    case "observation": {
      const subject = sources.getObservation(target.id)?.primarySubject.id;
      return subject && sources.getProject(subject)
        ? { place: { projectId: subject, level: "History" }, exact: true }
        : null;
    }
    default:
      return null;
  }
}

/** The key that identifies an intent, so repeating one does not re-navigate. */
export const intentKey = (intent: AppIntent | null) =>
  intent?.target ? `${intent.target.kind}:${intent.target.id}` : "";
