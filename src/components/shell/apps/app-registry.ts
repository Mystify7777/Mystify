import { createAppRegistry } from "@/components/shell/apps/registry";
import { assistantApp } from "@/features/assistant/app";
import { certificationsApp } from "@/features/certifications/app";
import { labApp } from "@/features/lab/app";
import { profileApp } from "@/features/profile/app";
import { engineRoomApp } from "@/features/engineer/app";
import { discoverApp } from "@/features/explorer/app";
import { journeyApp } from "@/features/journey/app";
import { terminalApp } from "@/features/terminal/app";
import { trashApp } from "@/features/trash/app";
import { observatoryIndexApp } from "@/features/observatory-index/app";

/**
 * The production app registry (ADR-0001). The shell mounts, launches and
 * lists every app here. Projects is still wired by hand in the shell; add an
 * app by appending its definition to this list.
 */
export const appRegistry = createAppRegistry([
  profileApp,
  labApp,
  certificationsApp,
  terminalApp,
  engineRoomApp,
  discoverApp,
  journeyApp,
  trashApp,
  assistantApp,
  observatoryIndexApp,
]);
