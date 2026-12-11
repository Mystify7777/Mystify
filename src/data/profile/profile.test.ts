import { describe, expect, it } from "vitest";
import { PROFILE_LINKS } from "@/data/profile/links";
import { getProfile } from "@/data/profile/store";
import { getPattern, getProject, getProjects } from "@/data/registry/store";
import {
  CATEGORY_INTEGRITY,
  RECRUITER_CONTACT,
  RECRUITER_CREDENTIALS,
  RECRUITER_IDENTITY,
  RECRUITER_RESUME_PATH,
} from "@/features/recruiter/recruiter-content";

const profile = getProfile();

/** Every authored string, flattened, for scanning. */
function authoredStrings(): string[] {
  return [
    profile.name,
    profile.education.degree,
    profile.education.institution,
    profile.engineeringIdentity.name,
    profile.engineeringIdentity.distinction,
    ...profile.separations.flatMap((s) => [s.from, s.into]),
    ...profile.lessons.flatMap((l) => [l.subject, l.lesson]),
    ...profile.scopeSteps.flatMap((s) => [s.level, s.concern]),
    ...profile.candidates.flatMap((c) => [c.name, c.note]),
    ...profile.achievements.map((a) => a.label),
    ...profile.contributions.map((c) => c.label),
  ];
}

describe("profile data: provenance", () => {
  const sourced = [
    profile.education,
    profile.engineeringIdentity,
    ...PROFILE_LINKS,
    ...profile.separations,
    ...profile.lessons,
    ...profile.scopeSteps,
    ...profile.candidates,
    ...profile.achievements,
    ...profile.contributions,
  ];

  it("gives every authored statement a source", () => {
    for (const item of sourced) {
      expect(item.source.trim(), JSON.stringify(item)).not.toBe("");
    }
  });

  it("uses unique IDs within each list", () => {
    for (const list of [
      profile.separations,
      profile.lessons,
      profile.scopeSteps,
      profile.candidates,
      profile.achievements,
      profile.contributions,
    ]) {
      const ids = list.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe("profile data: registry references", () => {
  it("only references projects that exist in the registry", () => {
    const ids = [
      ...profile.lessons.flatMap((l) => l.projectIds),
      ...profile.scopeSteps.flatMap((s) => s.projectIds),
    ];
    for (const id of ids) {
      expect(getProject(id), `unknown project "${id}"`).toBeDefined();
    }
  });

  it("presents the engineering identity as a sourced candidate", () => {
    expect(profile.engineeringIdentity.name).toBe("Category Integrity");
    expect(profile.engineeringIdentity.status).toBe("candidate");
    expect(profile.engineeringIdentity.source.trim()).not.toBe("");
  });

  it("claims no registry Pattern anywhere in the authored data", () => {
    // The pattern is unconfirmed (derived, evidence unresolved): no reference.
    expect(JSON.stringify(profile)).not.toMatch(/pat-\d/);
    expect(profile).not.toHaveProperty("principlePatternId");
  });

  it("covers every AquaVeda version record in its lesson and scope step", () => {
    const versions = getProjects()
      .filter((project) => project.name === "AquaVeda")
      .map((project) => project.id);
    const lesson = profile.lessons.find((l) => l.subject === "AquaVeda");
    const step = profile.scopeSteps.find((s) => s.id === "community");
    expect(versions.length).toBeGreaterThan(1);
    for (const id of versions) {
      expect(lesson?.projectIds).toContain(id);
      expect(step?.projectIds).toContain(id);
    }
  });

  it("orders the scope progression exactly as the source does", () => {
    expect(profile.scopeSteps.map((s) => s.level)).toEqual([
      "Application level",
      "Product level",
      "Business level",
      "Community level",
      "Engineering level",
      "Knowledge level",
    ]);
  });
});

describe("profile data: no repetition of the Evidence Card", () => {
  const cardCopy = [
    RECRUITER_IDENTITY.thesis,
    RECRUITER_IDENTITY.engineeringPrinciple,
    CATEGORY_INTEGRITY.statement,
    ...RECRUITER_CREDENTIALS.map((credential) => credential.value),
    getPattern("pat-01")?.statement ?? "",
  ].map((text) => text.toLowerCase());

  it("repeats none of the card's sentences or credentials", () => {
    for (const text of authoredStrings()) {
      const lower = text.toLowerCase();
      for (const copy of cardCopy) {
        expect(copy.includes(lower) && lower.length >= 20, text).toBe(false);
        expect(lower.includes(copy) && copy.length >= 8, text).toBe(false);
      }
    }
  });

  it("leaves out the credentials the card already carries", () => {
    const text = authoredStrings().join(" ").toLowerCase();
    expect(text).not.toContain("cgpa");
    expect(text).not.toContain("8.52");
    expect(text).not.toContain("sih");
  });

  it("does not use the card's role line", () => {
    expect(authoredStrings().join(" ")).not.toContain(RECRUITER_IDENTITY.role);
  });
});

describe("profile data: descriptions, not conclusions", () => {
  it("never states the source's conclusion that the progression is evidence", () => {
    const text = authoredStrings().join(" ").toLowerCase();
    expect(text).not.toContain("not branding");
    expect(text).not.toContain("makes it evidence");
  });

  it("states what the identity is not, from the same source as its name", () => {
    expect(profile.engineeringIdentity.distinction).toContain(
      "not separation of concerns for maintainability",
    );
    expect(profile.engineeringIdentity.source).toContain("§5.1");
  });
});

describe("profile links", () => {
  it("gives every link a source", () => {
    for (const link of PROFILE_LINKS) {
      expect(link.source.trim(), link.id).not.toBe("");
    }
  });

  it("leaves out what the Recruiter layer owns or the source has not settled", () => {
    for (const link of PROFILE_LINKS) {
      expect(link.href).not.toContain("mailto:");
      expect(link.href).not.toContain(RECRUITER_RESUME_PATH);
      expect(link.href.endsWith(".pdf")).toBe(false);
    }
  });

  it("lists https links with unique IDs", () => {
    expect(new Set(PROFILE_LINKS.map((l) => l.id)).size).toBe(
      PROFILE_LINKS.length,
    );
    for (const link of PROFILE_LINKS) {
      expect(link.href.startsWith("https://")).toBe(true);
    }
  });

  it("stays identical to the Recruiter contact card's links", () => {
    expect(PROFILE_LINKS.map(({ label, href }) => ({ label, href }))).toEqual(
      RECRUITER_CONTACT.links.map(({ label, href }) => ({ label, href })),
    );
  });
});

describe("profile data: contributions", () => {
  it("keeps contributions out of general achievements", () => {
    const achievementIds = profile.achievements.map((a) => a.id);
    for (const contribution of profile.contributions) {
      expect(achievementIds).not.toContain(contribution.id);
    }
  });

  it("includes the sourced Hacktoberfest 2023 record and nothing it does not state", () => {
    const record = profile.contributions.find((c) => c.id === "hacktoberfest");
    expect(record?.since).toBe(2023);
    expect(record?.kind).toBe("community-program");
    // Only these fields exist: no counts, impact or unverified links.
    expect(Object.keys(record!).sort()).toEqual(
      ["id", "kind", "label", "since", "source"].sort(),
    );
  });

  it("only links to verified https URLs when a link is given", () => {
    for (const contribution of profile.contributions) {
      if (contribution.href !== undefined) {
        expect(contribution.href).toMatch(/^https:\/\//);
      }
    }
  });
});
