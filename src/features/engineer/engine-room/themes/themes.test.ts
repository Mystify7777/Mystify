import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { INVESTIGATIONS } from "../investigation/registry";
import { THEMES } from "./content";

const examples = THEMES.flatMap((theme) => theme.examples);

describe("themes", () => {
  it("has stable, unique ids", () => {
    const ids = [...THEMES.map((t) => t.id), ...examples.map((e) => e.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("states a gap and compares at least two projects per theme", () => {
    for (const theme of THEMES) {
      expect(theme.examples.length).toBeGreaterThan(1);
      expect(theme.gaps.length).toBeGreaterThan(0);
    }
  });

  it("points only at real projects and their own investigations", () => {
    for (const example of examples) {
      expect(getProject(example.projectId)).toBeTruthy();
      expect(example.limits.length).toBeGreaterThan(0);
      if (!example.investigationId) continue;
      expect(
        INVESTIGATIONS.find((item) => item.id === example.investigationId)
          ?.projectId,
      ).toBe(example.projectId);
    }
  });

  it("pins every evidence link to the example's revision", () => {
    for (const example of examples) {
      const repo = getProject(example.projectId)!.repository!.repo;
      expect(example.evidence.length).toBeGreaterThan(0);
      for (const link of example.evidence) {
        expect(link.href).toContain(`/${repo}/blob/${example.revision}/`);
      }
    }
  });
});
