// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  openProjectInShell,
  openProjectsIndexInShell,
  type ProjectOpenerAppId,
} from "@/features/projects/open-in-shell";
import { useObservatoryStore } from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();

beforeEach(() =>
  useObservatoryStore.setState({ commands: [], notifications: [] }),
);

const withCommands = (...ids: string[]) => {
  const spies = Object.fromEntries(ids.map((id) => [id, vi.fn()]));
  useObservatoryStore.setState({
    commands: ids.map((id) => ({ id, label: id, execute: spies[id] })),
  });
  return spies;
};

describe("openProjectInShell", () => {
  it("runs the shell's command for exactly that project, and says nothing", () => {
    const spies = withCommands(
      "projects.open.halotask",
      "projects.open.shopstock",
    );
    openProjectInShell("halotask", "discover");
    expect(spies["projects.open.halotask"]).toHaveBeenCalledTimes(1);
    expect(spies["projects.open.shopstock"]).not.toHaveBeenCalled();
    expect(store().notifications).toHaveLength(0);
  });

  it("reports a missing command instead of doing nothing", () => {
    openProjectInShell("halotask", "discover");
    expect(store().notifications).toHaveLength(1);
    expect(store().notifications[0]).toMatchObject({
      severity: "warning",
      message:
        "HaloTask Pro could not be opened from here. Try the Projects window.",
    });
  });

  it("marks the app that asked, so the dock can flag its icon", () => {
    openProjectInShell("halotask", "discover");
    openProjectInShell("aquaveda-v0", "trash");
    // The store lists newest first; what matters is each notice's own app.
    const byProject = Object.fromEntries(
      store().notifications.map((n) => [
        n.message.split(" could")[0],
        n.appIds,
      ]),
    );
    expect(byProject).toEqual({
      "HaloTask Pro": ["discover"],
      "AquaVeda v0": ["trash"],
    });
  });

  it("marks no app when none is given", () => {
    openProjectInShell("halotask");
    expect(store().notifications[0].appIds).toBeUndefined();
  });

  it("names an unknown project by its id rather than failing", () => {
    openProjectInShell("no-such-project", "trash");
    expect(store().notifications[0].message).toBe(
      "no-such-project could not be opened from here. Try the Projects window.",
    );
  });

  it("gives every failure its own notification id", () => {
    openProjectInShell("halotask", "discover");
    openProjectInShell("shopstock", "discover");
    const [a, b] = store().notifications;
    expect(a.id).not.toBe(b.id);
  });
});

describe("openProjectsIndexInShell", () => {
  it("runs the index command", () => {
    const spies = withCommands("projects.open");
    openProjectsIndexInShell("trash");
    expect(spies["projects.open"]).toHaveBeenCalledTimes(1);
  });

  it("reports a missing index command, marking the asking app", () => {
    openProjectsIndexInShell("trash");
    expect(store().notifications[0]).toMatchObject({
      severity: "warning",
      message:
        "Projects could not be opened from here. Try the Projects window.",
      appIds: ["trash"],
    });
  });
});

describe("which apps may ask", () => {
  it("is limited to the apps that open projects", () => {
    const allowed: ProjectOpenerAppId[] = ["discover", "trash"];
    expect(allowed).toHaveLength(2);

    // Compile-time guard: tsc fails this file if the type loosens to string.
    const neverCalled = () => {
      // @ts-expect-error "lab" does not open projects
      openProjectInShell("halotask", "lab");
      // @ts-expect-error an arbitrary string is not an app
      openProjectsIndexInShell("whatever");
    };
    expect(typeof neverCalled).toBe("function");
  });
});
