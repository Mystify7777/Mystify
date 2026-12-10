import { describe, expect, it, vi } from "vitest";
import { SHARED_APP_ACCESS } from "@/components/shell/apps/contract";
import {
  buildAppCommands,
  createAppRegistry,
  planLaunch,
} from "@/components/shell/apps/registry";
import { profileApp, profileLaunchRequest } from "@/features/profile/app";

const registry = createAppRegistry([profileApp]);
const state = (
  mode: "recruiter" | "explorer" | "engineer" | null,
  windows: { id: string; isOpen: boolean; isMinimized: boolean }[] = [],
) => ({ mode, windows });

describe("profileApp registration", () => {
  it("is a valid registration with the stable ID and shared access", () => {
    expect(profileApp.id).toBe("profile");
    expect(profileApp.access).toBe(SHARED_APP_ACCESS);
    expect(registry.get("profile")).toBe(profileApp);
  });

  it("is surfaced in every mode", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(registry.forMode(mode)).toContain(profileApp);
    }
  });

  it("derives an Open Profile command", () => {
    const open = vi.fn();
    const [command] = buildAppCommands(profileApp, {
      mode: "recruiter",
      isOpen: false,
      open,
    });
    expect(command).toMatchObject({
      id: "profile.open",
      label: "Open Profile",
    });
  });
});

describe("linking to the Profile", () => {
  it("launches for a project target", () => {
    const request = profileLaunchRequest({ kind: "project", id: "devlens" });
    expect(request).toEqual({
      appId: "profile",
      intent: { target: { kind: "project", id: "devlens" } },
    });
    expect(planLaunch(registry, state("explorer"), request)).toMatchObject({
      kind: "launch",
      windowAction: "open",
      intent: { target: { kind: "project", id: "devlens" } },
    });
  });

  it("does not accept pattern targets while the identity is a candidate", () => {
    expect(profileApp.accepts).toEqual(["project"]);
    expect(
      planLaunch(
        registry,
        state("engineer"),
        profileLaunchRequest({ kind: "pattern", id: "pat-01" }),
      ),
    ).toMatchObject({ kind: "unsupported-target", appId: "profile" });
  });

  it("restores a minimized Profile window when linked to again", () => {
    expect(
      planLaunch(
        registry,
        state("recruiter", [
          { id: "profile", isOpen: true, isMinimized: true },
        ]),
        profileLaunchRequest({ kind: "project", id: "devlens" }),
      ),
    ).toMatchObject({ kind: "launch", windowAction: "restore" });
  });

  it("rejects a target kind it cannot render instead of dropping it", () => {
    expect(
      planLaunch(
        registry,
        state("explorer"),
        profileLaunchRequest({ kind: "constraint", id: "c1" }),
      ).kind,
    ).toBe("unsupported-target");
  });
});
