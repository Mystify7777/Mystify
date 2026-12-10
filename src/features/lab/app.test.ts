import { describe, expect, it, vi } from "vitest";
import { SHARED_APP_ACCESS } from "@/components/shell/apps/contract";
import {
  buildAppCommands,
  createAppRegistry,
  planLaunch,
} from "@/components/shell/apps/registry";
import { labApp } from "@/features/lab";

const registry = createAppRegistry([labApp]);
const state = (
  mode: "recruiter" | "explorer" | "engineer" | null,
  windows: { id: string; isOpen: boolean; isMinimized: boolean }[] = [],
) => ({ mode, windows });

describe("labApp registration", () => {
  it("is a valid registration with the reserved ID and shared access", () => {
    expect(labApp.id).toBe("lab");
    expect(labApp.access).toBe(SHARED_APP_ACCESS);
    expect(registry.get("lab")).toBe(labApp);
  });

  it("is surfaced in every mode", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(registry.forMode(mode)).toContain(labApp);
    }
  });

  it("derives an Open Lab command", () => {
    const [command] = buildAppCommands(labApp, {
      mode: "recruiter",
      isOpen: false,
      open: vi.fn(),
    });
    expect(command).toMatchObject({ id: "lab.open", label: "Open Lab" });
  });

  it("launches for a project target and rejects other kinds", () => {
    expect(labApp.accepts).toEqual(["project"]);
    const target = { kind: "project", id: "devlens" } as const;
    expect(
      planLaunch(registry, state("explorer"), {
        appId: "lab",
        intent: { target },
      }),
    ).toMatchObject({ kind: "launch", windowAction: "open" });
    expect(
      planLaunch(registry, state("engineer"), {
        appId: "lab",
        intent: { target: { kind: "pattern", id: "pat-01" } },
      }).kind,
    ).toBe("unsupported-target");
  });

  it("restores a minimized Lab window when launched again", () => {
    expect(
      planLaunch(
        registry,
        state("recruiter", [{ id: "lab", isOpen: true, isMinimized: true }]),
        { appId: "lab" },
      ),
    ).toMatchObject({ kind: "launch", windowAction: "restore" });
  });
});
