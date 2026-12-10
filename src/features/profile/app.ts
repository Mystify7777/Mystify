import {
  SHARED_APP_ACCESS,
  defineApp,
  type TraversalTarget,
} from "@/components/shell/apps/contract";
import type { LaunchRequest } from "@/components/shell/apps/registry";
import { ProfileApp } from "@/features/profile/profile-app";

/**
 * The Profile App's registration. Not mounted yet: append it to
 * `createAppRegistry([...])` when the shell adopts the registry (ADR-0001).
 */
export const profileApp = defineApp({
  id: "profile",
  title: "Profile",
  description:
    "The engineer behind the work: identity, progression and working principles.",
  keywords: ["about", "identity", "principles", "background", "engineer"],
  access: SHARED_APP_ACCESS,
  accepts: ["project"],
  component: ProfileApp,
});

/**
 * How another app links to the Profile: a project target shows what that
 * project says about the engineer. The Projects App uses this once apps can
 * launch each other.
 *
 * Pattern targets are not accepted: the engineering identity is a candidate,
 * not a confirmed registry Pattern. Re-accept "pattern" when it is confirmed.
 */
export function profileLaunchRequest(target: TraversalTarget): LaunchRequest {
  return { appId: profileApp.id, intent: { target } };
}
