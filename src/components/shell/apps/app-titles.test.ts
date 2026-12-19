import { describe, expect, it } from "vitest";
import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import {
  appTitle,
  buildAppCommands,
  createAppRegistry,
  planLaunch,
} from "@/components/shell/apps/registry";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const Empty = () => null;
const named = defineApp({
  id: "trash",
  title: "Trash",
  titles: { recruiter: "Recycle Bin", explorer: "Archive Vault" },
  description: "d",
  access: SHARED_APP_ACCESS,
  component: Empty,
});
const plain = defineApp({
  id: "lab",
  title: "Lab",
  description: "d",
  access: SHARED_APP_ACCESS,
  component: Empty,
});

describe("appTitle", () => {
  it("uses a mode's own title where the app has one", () => {
    expect(appTitle(named, "recruiter")).toBe("Recycle Bin");
    expect(appTitle(named, "explorer")).toBe("Archive Vault");
  });

  it("falls back to the base title for a mode it does not name", () => {
    expect(appTitle(named, "engineer")).toBe("Trash");
  });

  it("falls back to the base title when no mode is chosen", () => {
    expect(appTitle(named, null)).toBe("Trash");
  });

  it("is just the title for an app with no per-mode titles", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(appTitle(plain, mode)).toBe("Lab");
    }
  });
});

describe("registering an app with per-mode titles", () => {
  it("is accepted", () => {
    expect(createAppRegistry([named]).get("trash")).toBe(named);
  });

  it("rejects a blank title for a mode, naming the mode", () => {
    const bad = defineApp({ ...named, titles: { explorer: "  " } });
    expect(() => createAppRegistry([bad])).toThrow(/empty explorer title/);
  });
});

describe("launching and listing it", () => {
  const registry = createAppRegistry([named]);
  const launch = (mode: ObservatoryMode) =>
    planLaunch(registry, { mode, windows: [] }, { appId: "trash" });

  it("opens the window under the mode's title", () => {
    for (const [mode, title] of [
      ["recruiter", "Recycle Bin"],
      ["explorer", "Archive Vault"],
      ["engineer", "Trash"],
    ] as const) {
      const plan = launch(mode);
      expect(plan.kind).toBe("launch");
      if (plan.kind === "launch") expect(plan.window.title).toBe(title);
    }
  });

  it("labels its palette command with the mode's title", () => {
    const [command] = buildAppCommands(named, {
      mode: "explorer",
      isOpen: false,
      open: () => {},
    });
    expect(command.label).toBe("Open Archive Vault");
  });
});
