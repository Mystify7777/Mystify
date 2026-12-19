import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import { AssistantApp } from "@/features/assistant/assistant-app";

/**
 * The Assistant. A fixed guide to the Observatory in every mode, named in each
 * mode's own voice (the dock's hover names match), with a reserved slot for a
 * live chat that is not connected yet. It takes no registry target.
 *
 * Registered in `components/shell/apps/app-registry.ts`.
 */
export const assistantApp = defineApp({
  id: "assistant",
  title: "Assistant",
  titles: {
    recruiter: "Get Help",
    explorer: "Observatory Guide",
    engineer: "System Assistant",
  },
  description:
    "A guide to finding your way around, with a place reserved for live chat.",
  keywords: ["help", "guide", "assistant", "chat", "how", "faq", "support"],
  access: SHARED_APP_ACCESS,
  component: AssistantApp,
});
