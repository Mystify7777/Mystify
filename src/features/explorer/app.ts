import { defineApp } from "@/components/shell/apps/contract";
import { DiscoverApp } from "@/features/explorer/discover-app";

/** Explorer only: browse, search and filter the whole portfolio. */
export const discoverApp = defineApp({
  id: "discover",
  title: "Discover",
  description:
    "Search and filter every project by kind, technology and status, and follow related work.",
  keywords: [
    "search",
    "filter",
    "browse",
    "catalogue",
    "technology",
    "explore",
  ],
  access: { explorer: "connected" },
  component: DiscoverApp,
});
