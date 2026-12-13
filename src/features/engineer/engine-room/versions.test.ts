import { describe, expect, it } from "vitest";
import { engineRoomSources } from "./model";
import { compareVersions } from "./versions";

const compare = (id: string) =>
  compareVersions(engineRoomSources.getProject(id)!, engineRoomSources)!;
const cell = (id: string, version: string, row: string) => {
  const table = compare(id);
  return table.columns.find((c) => c.id === version)!.values[
    table.rows.indexOf(row)
  ];
};

describe("AquaVeda version comparison", () => {
  it("has the same three columns from any version, oldest first", () => {
    for (const from of ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]) {
      expect(compare(from).columns.map((c) => c.id)).toEqual([
        "aquaveda-v0",
        "aquaveda-v1",
        "aquaveda-v2",
      ]);
      expect(compare(from).columns.find((c) => c.isCurrent)?.id).toBe(from);
    }
  });

  it("reads each version from its own record, without flattening", () => {
    expect(cell("aquaveda-v2", "aquaveda-v0", "Repository")).toBe(
      "Mystify7777/AquaVeda",
    );
    expect(cell("aquaveda-v2", "aquaveda-v1", "Repository")).toBe(
      "Mystify7777/AquaVeda2",
    );
    expect(cell("aquaveda-v2", "aquaveda-v2", "Repository")).toBe(
      "Mystify7777/aquaveda-v2",
    );
    expect(cell("aquaveda-v2", "aquaveda-v1", "Status")).toBe("Dormant");
    expect(cell("aquaveda-v2", "aquaveda-v1", "Deployment status")).toBe(
      "Not deployed",
    );
    expect(cell("aquaveda-v2", "aquaveda-v0", "Deployment status")).toBe(
      "Verified live",
    );
  });

  it("leaves a blank blank, and counts only recorded records", () => {
    expect(cell("aquaveda-v2", "aquaveda-v0", "Recorded tradeoffs")).toBeNull();
    expect(cell("aquaveda-v2", "aquaveda-v2", "Recorded tradeoffs")).toBe(
      "5 tradeoffs",
    );
    expect(cell("aquaveda-v2", "aquaveda-v2", "Investigations")).toBe(
      "1 investigation",
    );
    expect(cell("aquaveda-v2", "aquaveda-v1", "Investigations")).toBeNull();
  });

  it("is null for a project with no other version", () => {
    expect(
      compareVersions(
        engineRoomSources.getProject("devlens")!,
        engineRoomSources,
      ),
    ).toBeNull();
  });
});
