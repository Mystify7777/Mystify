import { describe, expect, it } from "vitest";
import { describeNode } from "@/features/observatory-index/describe";
import type { IndexNode } from "@/features/observatory-index/types";

// An app node, as the world would hold it: only the reference matters here.
const appNode = (appId: string) =>
  ({
    id: `feature:${appId}`,
    sectorId: "sector",
    ref: { kind: "feature", appId },
    position: { x: 0, y: 0 },
  }) as unknown as IndexNode;

describe("describeNode names an app the way the mode names it", () => {
  it.each([
    ["recruiter", "Recycle Bin"],
    ["explorer", "Archive Vault"],
    ["engineer", "Null Container"],
  ] as const)("%s: %s", (mode, name) => {
    expect(describeNode(appNode("trash"), mode)?.title).toBe(name);
  });

  it("uses the app's base title when no mode is given", () => {
    expect(describeNode(appNode("trash"))?.title).toBe("Trash");
    expect(describeNode(appNode("trash"), null)?.title).toBe("Trash");
  });

  it("is unchanged for an app with one name in every mode", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(describeNode(appNode("lab"), mode)?.title).toBe("Lab");
    }
  });

  it("still describes an app that is not registered as nothing", () => {
    expect(describeNode(appNode("not-an-app"), "explorer")).toBeUndefined();
  });
});
