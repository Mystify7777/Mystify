import { defineApp } from "@/components/shell/apps/contract";
import { JourneyApp } from "@/features/journey/journey-app";

/** Explorer only: the immersive telling. Other modes read the Profile. */
export const journeyApp = defineApp({
  id: "journey",
  title: "Journey",
  description:
    "How the scope of the work widened, told as a scroll story from the Profile's own content.",
  keywords: [
    "story",
    "scroll",
    "profile",
    "progression",
    "timeline",
    "narrative",
  ],
  access: { explorer: "connected" },
  component: JourneyApp,
});
