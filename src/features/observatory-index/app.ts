import { defineApp } from "@/components/shell/apps/contract";
import { IndexApp } from "@/features/observatory-index/index-app";

/** Explorer only: the spatial overview of what exists and how it connects. */
export const observatoryIndexApp = defineApp({
  id: "observatory-index",
  title: "Index",
  description: "A map of the projects and the recorded links between them.",
  keywords: ["map", "connections", "sectors", "relationships", "versions"],
  access: { explorer: "connected" },
  component: IndexApp,
});
