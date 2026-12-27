// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearDiscovery,
  DISCOVERY_KEY,
  loadDiscovery,
  openDiscovery,
} from "@/features/observatory-index/discovery";

describe("discovery history", () => {
  beforeEach(() => clearDiscovery());

  it("saves a discovery once and clears it", () => {
    openDiscovery("aquaveda-evolution");
    openDiscovery("aquaveda-evolution");
    expect(loadDiscovery().opened).toEqual(["aquaveda-evolution"]);
    expect(localStorage.getItem(DISCOVERY_KEY)).toContain("aquaveda");
    clearDiscovery();
    expect(localStorage.getItem(DISCOVERY_KEY)).toBeNull();
  });

  it("ignores unknown ids and unreadable data", () => {
    localStorage.setItem(
      DISCOVERY_KEY,
      JSON.stringify({ version: 1, catalogued: ["x"], opened: ["gone"] }),
    );
    expect(loadDiscovery()).toMatchObject({ catalogued: [], opened: [] });
    localStorage.setItem(DISCOVERY_KEY, "{");
    expect(loadDiscovery().opened).toEqual([]);
  });
});
