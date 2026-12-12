import { defineApp } from "@/components/shell/apps/contract";
import { TerminalApp } from "@/features/terminal/terminal-app";

/**
 * Explorer and Engineer: a command line over what the session actually holds.
 * Recruiter is a bounded, guided view, so it has none.
 */
export const terminalApp = defineApp({
  id: "terminal",
  title: "Terminal",
  description:
    "Read the session log and status, list projects, and open apps from a command line.",
  keywords: ["log", "console", "command line", "shell", "status"],
  access: { explorer: "connected", engineer: "anatomy" },
  component: TerminalApp,
});
