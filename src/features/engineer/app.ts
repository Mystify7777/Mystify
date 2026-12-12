import { defineApp } from "@/components/shell/apps/contract";
import { EngineRoomApp } from "@/features/engineer/engine-room-app";

/** Engineer only: the evidence-backed investigations, opened on request. */
export const engineRoomApp = defineApp({
  id: "engine-room",
  title: "Engine Room",
  description:
    "Interactive, evidence-backed investigations of how a system behaves.",
  keywords: ["investigation", "architecture", "evidence", "halotask", "queue"],
  access: { engineer: "anatomy" },
  component: EngineRoomApp,
});
