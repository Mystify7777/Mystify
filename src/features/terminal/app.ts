import { defineApp } from "@/components/shell/apps/contract";
import { TerminalApp } from "@/features/terminal/terminal-app";

/** Engineer only: a command line over what the session actually holds. */
export const terminalApp = defineApp({
  id: "terminal",
  title: "Terminal",
  description:
    "Read the session log and status, list projects, and open apps from a command line.",
  keywords: ["log", "console", "command line", "shell", "status"],
  access: { engineer: "anatomy" },
  component: TerminalApp,
});
