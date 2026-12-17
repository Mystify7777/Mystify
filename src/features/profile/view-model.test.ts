import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import { PROFILE_DEPTH, profileDepthFor } from "@/features/profile/depth";
import {
  buildProfileView,
  type ProfileSection,
  type ProfileView,
} from "@/features/profile/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const view = (
  mode: ObservatoryMode | null,
  target?: { kind: "project" | "pattern" | "constraint"; id: string },
) => buildProfileView({ mode, intent: target ? { target } : null });

function section<Id extends ProfileSection["id"]>(
  profile: ProfileView,
  id: Id,
): Extract<ProfileSection, { id: Id }> {
  const found = profile.sections.find((s) => s.id === id);
  if (!found) throw new Error(`section "${id}" missing in ${profile.mode}`);
  return found as Extract<ProfileSection, { id: Id }>;
}

/** Every `provenance` key anywhere in a value, to check gating. */
function provenanceCount(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((n: number, item) => n + provenanceCount(item), 0);
  }
  if (value && typeof value === "object") {
    return Object.entries(value).reduce(
      (n, [key, child]) =>
        n + (key === "provenance" && child ? 1 : 0) + provenanceCount(child),
      0,
    );
  }
  return 0;
}

describe("lenses", () => {
  it("shows the sections each mode declares, in the order it declares", () => {
    for (const mode of MODES) {
      expect(view(mode).sections.map((s) => s.id)).toEqual(
        PROFILE_DEPTH[mode].sections,
      );
    }
  });

  it("leads with a different lens in each mode", () => {
    expect(view("recruiter").lens).toBe("identity");
    expect(view("explorer").sections[0].id).toBe("principles");
    expect(view("engineer").sections[0].id).toBe("node");
  });

  it("keeps progression and the node out of Recruiter", () => {
    const ids = view("recruiter").sections.map((s) => s.id);
    expect(ids).not.toContain("progression");
    expect(ids).not.toContain("node");
  });

  it("keeps the node out of Explorer", () => {
    expect(view("explorer").sections.map((s) => s.id)).not.toContain("node");
  });

  it("applies the Recruiter lens while no mode is selected", () => {
    expect(view(null)).toEqual(view("recruiter"));
    expect(profileDepthFor(null)).toBe(PROFILE_DEPTH.recruiter);
  });
});

describe("one identity, three lenses", () => {
  const strip = ({ identity }: ProfileView) => ({
    name: identity.name,
    degree: identity.degree,
    institution: identity.institution,
    graduating: identity.graduating,
  });

  it("never changes the identity facts between modes", () => {
    expect(strip(view("explorer"))).toEqual(strip(view("recruiter")));
    expect(strip(view("engineer"))).toEqual(strip(view("recruiter")));
  });

  it("never changes the separations between modes", () => {
    const texts = MODES.map((mode) =>
      section(view(mode), "principles").separations.map((s) => s.text),
    );
    expect(texts[1]).toEqual(texts[0]);
    expect(texts[2]).toEqual(texts[0]);
    expect(texts[0]).toHaveLength(5);
  });

  it("limits Recruiter to three lessons but reports the real total", () => {
    const recruiter = section(view("recruiter"), "principles");
    const explorer = section(view("explorer"), "principles");
    expect(recruiter.lessons).toHaveLength(3);
    expect(recruiter.totalLessons).toBe(5);
    expect(explorer.lessons).toHaveLength(5);
    expect(explorer.lessons.slice(0, 3)).toEqual(recruiter.lessons);
  });

  it("words a lesson exactly as the source does", () => {
    const lessons = section(view("explorer"), "principles").lessons;
    expect(lessons.map((l) => l.text)).toEqual([
      "CyberShield taught: remove unnecessary product scope",
      "HaloTask Pro taught: design for interruption, not ideal conditions",
      "StockSphere taught: model ownership before features",
      "AquaVeda taught: separate kinds of information before implementing them",
      "DevLens teaches: document architectural decisions before building on them",
    ]);
  });
});

describe("engineering identity is a candidate", () => {
  it.each(MODES)("labels it a candidate in %s", (mode) => {
    const { identity } = section(view(mode), "principles");
    expect(identity.name).toBe("Category Integrity");
    expect(identity.status).toBe("candidate");
    expect(identity.note).toBe(
      "Candidate. Not yet confirmed as a registry pattern.",
    );
  });

  it("never exposes a registry pattern record in any mode", () => {
    for (const mode of MODES) {
      const json = JSON.stringify(view(mode));
      expect(json).not.toMatch(/pat-\d/);
      expect(json).not.toContain("strength");
    }
  });

  it("tags the identity as AUTHORED in Engineer only", () => {
    expect(section(view("engineer"), "principles").identity.provenance).toEqual(
      { kind: "AUTHORED", ref: "Master Context v2 §5.1" },
    );
    expect(
      section(view("recruiter"), "principles").identity.provenance,
    ).toBeUndefined();
  });
});

describe("anatomy gating", () => {
  it("includes no provenance outside Engineer", () => {
    expect(provenanceCount(view("recruiter"))).toBe(0);
    expect(provenanceCount(view("explorer"))).toBe(0);
  });

  it("tags statements in Engineer as AUTHORED or REGISTRY", () => {
    const engineer = view("engineer");
    expect(provenanceCount(engineer)).toBeGreaterThan(10);
    const lesson = section(engineer, "principles").lessons[0];
    expect(lesson.provenance).toEqual({
      kind: "AUTHORED",
      ref: "Master Context v2 §5.3",
    });
    expect(section(engineer, "direction").active[0].provenance?.kind).toBe(
      "REGISTRY",
    );
  });

  it("exposes the raw enum status only in Engineer", () => {
    const status = (mode: ObservatoryMode) =>
      section(view(mode), "progression").chains[0].versions[0].status;
    expect(status("explorer")).toBe("Archived");
    expect(status("engineer")).toBe("ARCHIVED");
  });
});

describe("registry-derived content", () => {
  it("derives current direction from project status, not from a list", () => {
    const direction = section(view("recruiter"), "direction");
    const byStatus = (status: string) =>
      getProjects()
        .filter((project) => project.status === status)
        .map((project) => project.id);

    expect(direction.active.map((item) => item.id)).toEqual(byStatus("ACTIVE"));
    expect(direction.planned.map((item) => item.id)).toEqual(
      byStatus("PLANNED"),
    );
    expect(direction.planned.length).toBeGreaterThan(0);
  });

  it("names versioned projects with their version", () => {
    const names = section(view("recruiter"), "direction").active.map(
      (item) => item.name,
    );
    expect(names).toContain("AquaVeda v2");
    expect(names).not.toContain("AquaVeda");
  });

  it("orders the AquaVeda chain by version", () => {
    const chain = section(view("explorer"), "progression").chains;
    expect(chain).toHaveLength(1);
    expect(chain[0].name).toBe("AquaVeda");
    expect(chain[0].versions.map((v) => v.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
  });

  it("resolves each scope step to project names from the registry", () => {
    const scope = section(view("explorer"), "progression").scope;
    expect(scope.map((s) => [s.level, s.projectName])).toEqual([
      ["Application level", "CyberShield"],
      ["Product level", "HaloTask Pro"],
      ["Business level", "StockSphere"],
      ["Community level", "AquaVeda"],
      ["Engineering level", "DevLens"],
      ["Knowledge level", "Mystify Observatory"],
    ]);
  });

  it("labels the Prototype → Architecture → Production pattern as a candidate", () => {
    const candidates = section(view("explorer"), "progression").candidates;
    expect(candidates).toHaveLength(1);
    expect(candidates[0].note).toContain("Needs Discovery nodes");
  });
});

describe("node (Engineer)", () => {
  const node = () => section(view("engineer"), "node");

  it("says it is not a registry node and not graph edges", () => {
    expect(node().kind).toMatch(/Not a registry node/);
    expect(node().note).toMatch(/not graph edges/);
  });

  it("lists why each project is referenced", () => {
    const mystify = node().references.find((r) => r.id === "mystify");
    expect(mystify).toMatchObject({
      kind: "project",
      via: ["direction", "scope step"],
    });
  });

  it("references projects only, never a registry pattern", () => {
    expect(node().references.length).toBeGreaterThan(0);
    expect(node().references.every((r) => r.kind === "project")).toBe(true);
  });
});

describe("linking in from another app", () => {
  it("has no focus and no notice by default", () => {
    const profile = view("explorer");
    expect(profile.focus).toBeNull();
    expect(profile.notice).toBeNull();
  });

  it("focuses a project and finds its lesson and scope step", () => {
    const { focus, notice } = view("recruiter", {
      kind: "project",
      id: "aquaveda-v1",
    });
    expect(notice).toBeNull();
    expect(focus).toMatchObject({
      kind: "project",
      name: "AquaVeda v1",
      engineeringIdentity: "Coordinated Systems",
      scope: { level: "Community level" },
    });
    expect(focus?.kind === "project" && focus.lessons.map((l) => l.id)).toEqual(
      ["aquaveda"],
    );
  });

  it("finds a lesson even when Recruiter would not list it", () => {
    const { focus } = view("recruiter", { kind: "project", id: "devlens" });
    expect(focus?.kind === "project" && focus.lessons).toHaveLength(1);
  });

  it("still focuses a project the owner has written nothing about", () => {
    const { focus } = view("explorer", { kind: "project", id: "shopstock" });
    expect(focus).toMatchObject({
      kind: "project",
      name: "ShopStock",
      engineeringIdentity: "Event-Sourced Inventory",
      lessons: [],
    });
    expect(focus?.kind === "project" && focus.scope).toBeUndefined();
  });

  it("does not focus a pattern: the identity is a candidate, not a registry node", () => {
    const profile = view("engineer", { kind: "pattern", id: "pat-01" });
    expect(profile.focus).toBeNull();
    expect(profile.notice).toEqual({
      kind: "not-found",
      message: "Profile does not show pattern links.",
    });
  });

  it("reports an unknown project as not-found, never silently", () => {
    const profile = view("recruiter", { kind: "project", id: "nope" });
    expect(profile.focus).toBeNull();
    expect(profile.notice).toEqual({
      kind: "not-found",
      message: "This project is not in the registry.",
    });
  });

  it("says the same for any pattern ID, known to the registry or not", () => {
    for (const id of ["pat-01", "pat-99"]) {
      expect(view("explorer", { kind: "pattern", id }).notice?.message).toBe(
        "Profile does not show pattern links.",
      );
    }
  });

  it("reports any other kind it does not render, never silently", () => {
    expect(view("explorer", { kind: "constraint", id: "c1" }).notice).toEqual({
      kind: "not-found",
      message: "Profile does not show constraint links.",
    });
  });

  it("still builds the full profile around a notice", () => {
    const profile = view("recruiter", { kind: "project", id: "nope" });
    expect(profile.sections.map((s) => s.id)).toEqual(
      PROFILE_DEPTH.recruiter.sections,
    );
  });
});

describe("withProvenance", () => {
  it("adds sources to another mode's view without taking on its other rules", () => {
    const plain = buildProfileView({ mode: "explorer", intent: null });
    const sourced = buildProfileView({
      mode: "explorer",
      intent: null,
      withProvenance: true,
    });
    const lessonsOf = (view: typeof plain) => {
      const section = view.sections.find((item) => item.id === "principles");
      return section?.id === "principles" ? section.lessons : [];
    };

    expect(lessonsOf(plain).every((lesson) => !lesson.provenance)).toBe(true);
    expect(lessonsOf(sourced).every((lesson) => lesson.provenance)).toBe(true);
    // Same words, and still the Explorer view (not the evidence lens).
    expect(lessonsOf(sourced).map((l) => l.text)).toEqual(
      lessonsOf(plain).map((l) => l.text),
    );
    expect(sourced.anatomy).toBe(false);
  });
});
