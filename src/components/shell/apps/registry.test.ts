import { describe, expect, it, vi } from "vitest";
import {
  SHARED_APP_ACCESS,
  defineApp,
  type AppDefinition,
} from "@/components/shell/apps/contract";
import {
  buildAppCommands,
  createAppRegistry,
  describeAppState,
  planLaunch,
  type LaunchState,
} from "@/components/shell/apps/registry";

const Stub = () => null;

const projects = defineApp({
  id: "projects",
  title: "Projects",
  description: "Explore projects and their engineering evidence.",
  keywords: ["work", "portfolio"],
  access: SHARED_APP_ACCESS,
  accepts: ["project"],
  component: Stub,
});

const profile = defineApp({
  id: "profile",
  title: "Profile",
  description: "Identity and timeline.",
  access: SHARED_APP_ACCESS,
  component: Stub,
});

const lab = defineApp({
  id: "lab",
  title: "Lab",
  description: "Experiments.",
  access: SHARED_APP_ACCESS,
  component: Stub,
});

// A hypothetical engineer-only app, to exercise mode gating.
const certifications = defineApp({
  id: "certifications",
  title: "Certifications",
  description: "Credentials.",
  access: { engineer: "anatomy" },
  component: Stub,
});

const registry = createAppRegistry([projects, profile, lab, certifications]);

type TestWindow = { id: string; isOpen?: boolean; isMinimized?: boolean };

// Window IDs are plain strings: the store may hold windows for apps that this
// test registry does not know about.
const state = (
  mode: LaunchState["mode"],
  windows: TestWindow[] = [],
): LaunchState => ({
  mode,
  windows: windows.map((window) => ({
    id: window.id,
    isOpen: window.isOpen ?? true,
    isMinimized: window.isMinimized ?? false,
  })),
});

describe("createAppRegistry", () => {
  it("keeps registration order and looks apps up by ID", () => {
    expect(registry.all().map((app) => app.id)).toEqual([
      "projects",
      "profile",
      "lab",
      "certifications",
    ]);
    expect(registry.get("projects")).toBe(projects);
    expect(registry.get("nope")).toBeUndefined();
  });

  it("rejects a duplicate registration", () => {
    expect(() => createAppRegistry([projects, projects])).toThrow(
      /more than once/,
    );
  });

  it("rejects an ID that is not declared in the contract", () => {
    const rogue = { ...projects, id: "rogue" } as unknown as AppDefinition;
    expect(() => createAppRegistry([rogue])).toThrow(/not a declared app ID/);
  });

  it("rejects an app that supports no mode", () => {
    expect(() => createAppRegistry([{ ...projects, access: {} }])).toThrow(
      /at least one mode/,
    );
  });

  it("rejects a blank title", () => {
    expect(() => createAppRegistry([{ ...projects, title: "  " }])).toThrow(
      /needs a title/,
    );
  });

  it("lists only the apps a mode surfaces", () => {
    expect(registry.forMode("engineer").map((app) => app.id)).toContain(
      "certifications",
    );
    expect(registry.forMode("recruiter").map((app) => app.id)).toEqual([
      "projects",
      "profile",
      "lab",
    ]);
  });

  it("surfaces the recruiter set while no mode is selected", () => {
    expect(registry.forMode(null)).toEqual(registry.forMode("recruiter"));
  });
});

describe("planLaunch", () => {
  it("opens a new window for an app that is not open", () => {
    expect(
      planLaunch(registry, state("recruiter"), { appId: "projects" }),
    ).toEqual({
      kind: "launch",
      windowAction: "open",
      window: { id: "projects", title: "Projects", appId: "projects" },
      intent: undefined,
    });
  });

  it("carries a target the app accepts", () => {
    const intent = { target: { kind: "project" as const, id: "cybershield" } };
    const plan = planLaunch(registry, state("recruiter"), {
      appId: "projects",
      intent,
    });
    expect(plan).toMatchObject({ kind: "launch", intent });
  });

  it("leaves intent untouched when the request names none", () => {
    const plan = planLaunch(registry, state("explorer", [{ id: "projects" }]), {
      appId: "projects",
    });
    expect(plan).toMatchObject({ kind: "launch", intent: undefined });
  });

  it("rejects an unknown app", () => {
    expect(planLaunch(registry, state("explorer"), { appId: "nope" })).toEqual({
      kind: "unknown-app",
      appId: "nope",
    });
  });

  it("treats a reserved ID with no registered app as unknown", () => {
    const partial = createAppRegistry([projects]);
    expect(planLaunch(partial, state("explorer"), { appId: "lab" })).toEqual({
      kind: "unknown-app",
      appId: "lab",
    });
  });

  it("says not-surfaced, not illegal, when the mode does not surface the app", () => {
    expect(
      planLaunch(registry, state("recruiter"), { appId: "certifications" }),
    ).toEqual({
      kind: "not-surfaced",
      appId: "certifications",
      mode: "recruiter",
    });
  });

  it("applies the recruiter fallback when no mode is selected", () => {
    expect(
      planLaunch(registry, state(null), { appId: "certifications" }),
    ).toMatchObject({ kind: "not-surfaced", mode: "recruiter" });
  });

  it("rejects a target kind the app does not render", () => {
    const target = { kind: "constraint" as const, id: "c1" };
    expect(
      planLaunch(registry, state("explorer"), {
        appId: "projects",
        intent: { target },
      }),
    ).toEqual({ kind: "unsupported-target", appId: "projects", target });
  });

  it("rejects any target for an app that takes none", () => {
    expect(
      planLaunch(registry, state("explorer"), {
        appId: "profile",
        intent: { target: { kind: "project", id: "mystify" } },
      }),
    ).toMatchObject({ kind: "unsupported-target" });
  });

  it("checks the target before the window budget", () => {
    const plan = planLaunch(
      registry,
      state("recruiter", [{ id: "profile" }, { id: "lab" }]),
      {
        appId: "projects",
        intent: { target: { kind: "pattern", id: "pat-01" } },
      },
    );
    expect(plan.kind).toBe("unsupported-target");
  });

  it("ignores windows that are not open", () => {
    const plan = planLaunch(
      registry,
      state("recruiter", [
        { id: "projects", isOpen: false },
        { id: "profile", isOpen: false },
      ]),
      { appId: "lab" },
    );
    expect(plan).toMatchObject({ kind: "launch", windowAction: "open" });
  });

  describe("existing windows", () => {
    it("focuses a window that is already showing", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [{ id: "projects" }]),
        { appId: "projects" },
      );
      expect(plan).toMatchObject({ kind: "launch", windowAction: "focus" });
    });

    it("restores a minimized window instead of opening a new one", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [{ id: "projects", isMinimized: true }]),
        { appId: "projects" },
      );
      expect(plan).toMatchObject({
        kind: "launch",
        windowAction: "restore",
        window: { id: "projects" },
      });
    });

    it("restores a minimized window and still applies a new intent", () => {
      const intent = { target: { kind: "project" as const, id: "halotask" } };
      const plan = planLaunch(
        registry,
        state("explorer", [{ id: "projects", isMinimized: true }]),
        { appId: "projects", intent },
      );
      expect(plan).toMatchObject({
        kind: "launch",
        windowAction: "restore",
        intent,
      });
    });

    it("restores a minimized window even when the budget is full", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [
          { id: "projects", isMinimized: true },
          { id: "profile" },
        ]),
        { appId: "projects" },
      );
      expect(plan).toMatchObject({ kind: "launch", windowAction: "restore" });
    });

    it("focuses a showing window even when the budget is full", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [{ id: "projects" }, { id: "profile" }]),
        { appId: "profile" },
      );
      expect(plan).toMatchObject({ kind: "launch", windowAction: "focus" });
    });
  });

  describe("window limit", () => {
    it("refuses a third window in recruiter and names what is open", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [{ id: "projects" }, { id: "profile" }]),
        { appId: "lab" },
      );
      expect(plan).toEqual({
        kind: "window-limit",
        appId: "lab",
        limit: 2,
        open: ["projects", "profile"],
      });
    });

    it("counts a minimized window toward the limit", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [
          { id: "projects" },
          { id: "profile", isMinimized: true },
        ]),
        { appId: "lab" },
      );
      expect(plan).toMatchObject({
        kind: "window-limit",
        limit: 2,
        open: ["projects", "profile"],
      });
    });

    it("counts the limit even when every open window is minimized", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [
          { id: "projects", isMinimized: true },
          { id: "profile", isMinimized: true },
        ]),
        { appId: "lab" },
      );
      expect(plan.kind).toBe("window-limit");
    });

    it("admits a window once one is closed", () => {
      const plan = planLaunch(
        registry,
        state("recruiter", [{ id: "projects", isMinimized: true }]),
        { appId: "lab" },
      );
      expect(plan).toMatchObject({ kind: "launch", windowAction: "open" });
    });

    it("allows four windows in engineer and refuses the fifth", () => {
      // "future-app" stands for a window of an app registered elsewhere.
      const three = [{ id: "profile" }, { id: "lab" }, { id: "future-app" }];
      expect(
        planLaunch(registry, state("engineer", three), { appId: "projects" }),
      ).toMatchObject({ kind: "launch", windowAction: "open" });
      expect(
        planLaunch(
          registry,
          state("engineer", [...three, { id: "certifications" }]),
          { appId: "projects" },
        ),
      ).toMatchObject({ kind: "window-limit", limit: 4 });
    });

    it("allows four windows in explorer and refuses the fifth", () => {
      const four = [
        { id: "profile" },
        { id: "lab" },
        { id: "future-app" },
        { id: "other-app" },
      ];
      expect(
        planLaunch(registry, state("explorer", four.slice(0, 3)), {
          appId: "projects",
        }).kind,
      ).toBe("launch");
      expect(
        planLaunch(registry, state("explorer", four), { appId: "projects" }),
      ).toMatchObject({ kind: "window-limit", limit: 4 });
    });
  });
});

describe("buildAppCommands", () => {
  const open = vi.fn();

  it("derives one open command from the definition", () => {
    const commands = buildAppCommands(projects, {
      mode: "recruiter",
      isOpen: false,
      open,
    });
    expect(commands).toHaveLength(1);
    expect(commands[0]).toMatchObject({
      id: "projects.open",
      label: "Open Projects",
      description: projects.description,
      keywords: ["projects", "work", "portfolio"],
    });
    commands[0].execute();
    expect(open).toHaveBeenCalledWith();
  });

  it("contributes nothing in a mode that does not surface the app", () => {
    expect(
      buildAppCommands(certifications, {
        mode: "recruiter",
        isOpen: true,
        open,
      }),
    ).toEqual([]);
  });

  const withOwn = defineApp({
    ...projects,
    commands: ({ open: openApp }) => [
      {
        id: "projects.open-mystify",
        label: "Open Mystify in Projects",
        execute: () => openApp({ target: { kind: "project", id: "mystify" } }),
      },
    ],
  });

  it("adds the app's own commands only while its window is open", () => {
    const closed = buildAppCommands(withOwn, {
      mode: "explorer",
      isOpen: false,
      open,
    });
    const opened = buildAppCommands(withOwn, {
      mode: "explorer",
      isOpen: true,
      open,
    });
    expect(closed.map((command) => command.id)).toEqual(["projects.open"]);
    expect(opened.map((command) => command.id)).toEqual([
      "projects.open",
      "projects.open-mystify",
    ]);
  });

  it("rejects a command outside the app's namespace", () => {
    const rogue = defineApp({
      ...projects,
      commands: () => [{ id: "shell.hijack", label: "x", execute: () => {} }],
    });
    expect(() =>
      buildAppCommands(rogue, { mode: "explorer", isOpen: true, open }),
    ).toThrow(/must be "projects\.<verb>"/);
  });

  it("rejects a command with a namespace but no verb", () => {
    const rogue = defineApp({
      ...projects,
      commands: () => [{ id: "projects.", label: "x", execute: () => {} }],
    });
    expect(() =>
      buildAppCommands(rogue, { mode: "explorer", isOpen: true, open }),
    ).toThrow(/must be "projects\.<verb>"/);
  });

  it("rejects an app redefining its derived open command", () => {
    const rogue = defineApp({
      ...projects,
      commands: () => [{ id: "projects.open", label: "x", execute: () => {} }],
    });
    expect(() =>
      buildAppCommands(rogue, { mode: "explorer", isOpen: true, open }),
    ).toThrow(/not "projects\.open"/);
  });
});

describe("describeAppState", () => {
  it("keeps the wording the Projects App already uses", () => {
    expect(describeAppState("empty", "project").message).toBe(
      "No project selected.",
    );
    expect(describeAppState("not-found", "project").message).toBe(
      "This project is not in the registry.",
    );
  });

  it("says plainly that a failed app does not affect the rest", () => {
    expect(describeAppState("unavailable", "project")).toEqual({
      kind: "unavailable",
      message:
        "This project view could not be displayed. The rest of the Observatory is unaffected.",
    });
  });
});
