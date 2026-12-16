import { describe, expect, it } from "vitest";
import {
  buildProfileView,
  type ProfileSection,
} from "@/features/profile/view-model";
import { PROFILE_DEPTH } from "@/features/profile/depth";
import { RECRUITER_RESUME_PATH } from "@/features/recruiter/recruiter-content";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const view = (mode: ObservatoryMode) => buildProfileView({ mode });
const ids = (mode: ObservatoryMode) =>
  view(mode).sections.map((section) => section.id);
const find = <T extends ProfileSection["id"]>(
  mode: ObservatoryMode,
  id: T,
): Extract<ProfileSection, { id: T }> =>
  view(mode).sections.find((section) => section.id === id) as Extract<
    ProfileSection,
    { id: T }
  >;

describe("Profile depth matrix", () => {
  it("shows exactly the sections each mode declares, in order", () => {
    expect(ids("recruiter")).toEqual([
      "principles",
      "direction",
      "journey",
      "contributions",
      "recognition",
      "links",
    ]);
    expect(ids("explorer")).toEqual([
      "principles",
      "contributions",
      "recognition",
      "progression",
      "journey",
      "direction",
      "links",
    ]);
    expect(ids("engineer")).toEqual([
      "node",
      "principles",
      "progression",
      "direction",
      "contributions",
      "recognition",
      "links",
    ]);
    for (const mode of MODES) {
      expect(ids(mode)).toEqual(PROFILE_DEPTH[mode].sections);
    }
  });

  it("keeps open-source and community work its own section in every mode", () => {
    for (const mode of MODES) {
      const order = ids(mode);
      expect(order).toContain("contributions");
      expect(order.indexOf("contributions")).toBe(
        order.indexOf("recognition") - 1,
      );
      expect(find(mode, "contributions").items.map((i) => i.id)).toEqual([
        "hacktoberfest",
        "freecodecamp-cohort",
        "word-wizards",
        "catalog-service",
        "pulseboard",
        "cohort-pr-reviews",
        "cohort-merged-prs",
      ]);
      expect(find(mode, "recognition").items.map((i) => i.id)).not.toContain(
        "hacktoberfest",
      );
    }
  });

  it("uses the owner-confirmed LinkedIn URL and repository-backed GitHub URL", () => {
    const links = find("recruiter", "links").links;
    expect(links.find((link) => link.id === "linkedin")?.href).toBe(
      "https://www.linkedin.com/in/aryan-kumar-mystify7777",
    );
    expect(links.find((link) => link.id === "github")?.href).toBe(
      "https://github.com/Mystify7777",
    );
  });

  it("gives every mode the same identity, distinction, direction and links", () => {
    const pick = (mode: ObservatoryMode) => ({
      identity: view(mode).identity.name,
      distinction: find(mode, "principles").distinction.text,
      separations: find(mode, "principles").separations.map((s) => s.text),
      active: find(mode, "direction").active.map((d) => d.id),
      planned: find(mode, "direction").planned.map((d) => d.id),
      contributions: find(mode, "contributions").items.map((c) => c.label),
      links: find(mode, "links").links.map((l) => l.href),
    });
    expect(pick("explorer")).toEqual(pick("recruiter"));
    expect(pick("engineer")).toEqual(pick("recruiter"));
  });

  it("limits only the lessons, and only for Recruiter", () => {
    expect(find("recruiter", "principles").lessons).toHaveLength(3);
    expect(find("recruiter", "principles").totalLessons).toBe(5);
    expect(find("explorer", "principles").lessons).toHaveLength(5);
    expect(find("engineer", "principles").lessons).toHaveLength(5);
  });

  it("shows the progression only where the mode has progression", () => {
    expect(ids("recruiter")).not.toContain("progression");
    for (const mode of ["explorer", "engineer"] as const) {
      expect(find(mode, "progression").scope).toHaveLength(6);
    }
  });

  it("shows provenance, raw status codes and the node in Engineer only", () => {
    const hasProvenance = (mode: ObservatoryMode) =>
      JSON.stringify(view(mode).sections).includes('"provenance":{');
    expect(hasProvenance("recruiter")).toBe(false);
    expect(hasProvenance("explorer")).toBe(false);
    expect(hasProvenance("engineer")).toBe(true);
    expect(find("engineer", "links").links.every((l) => l.provenance)).toBe(
      true,
    );
    expect(ids("recruiter")).not.toContain("node");
    expect(ids("explorer")).not.toContain("node");
  });

  it("never links to the resume or an email address, which the Evidence Card and contact form own", () => {
    for (const mode of MODES) {
      const hrefs = find(mode, "links").links.map((l) => l.href);
      for (const href of hrefs) {
        expect(href).not.toContain(RECRUITER_RESUME_PATH);
        expect(href).not.toContain("mailto:");
      }
    }
  });
});
