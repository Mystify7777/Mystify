import { defineApp } from "@/components/shell/apps/contract";
import { ENGINE_ROOM_ACCEPTS } from "@/features/engineer/engine-room/intent";
import { EngineRoomApp } from "@/features/engineer/engine-room-app";

/** Engineer only: inspect a project rung by rung, and read evidence-backed investigations. */
export const engineRoomApp = defineApp({
  id: "engine-room",
  title: "Engine Room",
  description:
    "Inspect a project rung by rung, compare its versions, and read evidence-backed investigations.",
  keywords: [
    "investigation",
    "architecture",
    "evidence",
    "structure",
    "evolution",
    "tradeoffs",
    "constraints",
  ],
  access: { engineer: "anatomy" },
  accepts: ENGINE_ROOM_ACCEPTS,
  component: EngineRoomApp,
});
