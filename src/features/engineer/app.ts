import { defineApp } from "@/components/shell/apps/contract";
import { ENGINE_ROOM_ACCEPTS } from "@/features/engineer/engine-room/intent";
import { EngineRoomApp } from "@/features/engineer/engine-room-app";

/** Engineer only: compare projects by engineering question, or inspect one rung by rung. */
export const engineRoomApp = defineApp({
  id: "engine-room",
  title: "Engine Room",
  description:
    "Follow engineering questions across projects, or inspect one project rung by rung.",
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
