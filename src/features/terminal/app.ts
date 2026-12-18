import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import { TerminalApp } from "@/features/terminal/terminal-app";

/**
 * A command line over what the session actually holds, in every mode. The
 * window is shared; which commands it answers to depends on the mode it is
 * run in (see terminal-commands.ts): Recruiter gets navigation, projects and
 * search, Explorer adds discovery and session readings, Engineer the full set.
 */
export const terminalApp = defineApp({
  id: "terminal",
  title: "Terminal",
  description: "List and search projects, and open apps from a command line.",
  keywords: ["log", "console", "command line", "shell", "status"],
  access: SHARED_APP_ACCESS,
  component: TerminalApp,
});
