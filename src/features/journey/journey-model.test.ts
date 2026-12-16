import { describe, expect, it } from "vitest";
import {
  buildJourney,
  JOURNEY_FRAMING,
} from "@/features/journey/journey-model";
import { buildProfileView } from "@/features/profile/view-model";

const view = buildProfileView({
  mode: "explorer",
  intent: null,
  withProvenance: true,
});

describe("buildJourney", () => {
  const chapters = buildJourney();

  it("opens with the identity, as a candidate, and closes on the present", () => {
    expect(chapters[0]).toMatchObject({
      kind: "opening",
      title: { text: "Category Integrity" },
      caveat: "Candidate. Not yet confirmed as a registry pattern.",
    });
    expect(chapters.at(-1)).toMatchObject({ kind: "closing" });
  });

  it("follows the owner's scope progression, one chapter per step", () => {
    const scope = chapters.filter((chapter) => chapter.kind === "scope");
    expect(scope.map((chapter) => chapter.eyebrow)).toEqual([
      "Chapter 1 · Application level",
      "Chapter 2 · Product level",
      "Chapter 3 · Business level",
      "Chapter 4 · Community level",
      "Chapter 5 · Engineering level",
      "Chapter 6 · Knowledge level",
    ]);
    expect(scope[0]).toMatchObject({
      title: { text: "Trust decisions" },
      body: { text: "CyberShield" },
    });
  });

  it("attaches each lesson to its own project, in the owner's words", () => {
    const byId = Object.fromEntries(
      chapters.map((c) => [c.id, c.lessons.map((lesson) => lesson.text)]),
    );
    expect(byId.application).toEqual([
      "CyberShield taught: remove unnecessary product scope",
    ]);
    expect(byId.product).toEqual([
      "HaloTask Pro taught: design for interruption, not ideal conditions",
    ]);
    expect(byId.knowledge).toEqual([]);
  });

  it("shows the AquaVeda version chain only where it belongs", () => {
    const community = chapters.find((chapter) => chapter.id === "community");
    expect(community?.versions.map((version) => version.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
    expect(
      chapters
        .filter((chapter) => chapter.id !== "community")
        .every((chapter) => chapter.versions.length === 0),
    ).toBe(true);
  });

  it("names the registry projects each chapter is about", () => {
    const community = chapters.find((chapter) => chapter.id === "community");
    expect(community?.projects.map((project) => project.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
    expect(community?.projects.map((project) => project.name)).toEqual([
      "AquaVeda v0",
      "AquaVeda v1",
      "AquaVeda v2",
    ]);
  });
});

describe("provenance", () => {
  const chapters = buildJourney();
  const principles = view.sections.find((s) => s.id === "principles");
  const progression = view.sections.find((s) => s.id === "progression");

  it("keeps each lesson's own source, not the chapter's", () => {
    if (principles?.id !== "principles") throw new Error("no principles");
    for (const chapter of chapters) {
      for (const lesson of chapter.lessons) {
        const original = principles.lessons.find((l) => l.text === lesson.text);
        expect(lesson.source).toEqual(original?.provenance);
        expect(lesson.source).toBeDefined();
      }
    }
  });

  it("keeps each version's own source", () => {
    if (progression?.id !== "progression") throw new Error("no progression");
    const originals = progression.chains.flatMap((chain) => chain.versions);
    const community = chapters.find((chapter) => chapter.id === "community");
    for (const version of community?.versions ?? []) {
      expect(version.source).toEqual(
        originals.find((item) => item.id === version.id)?.provenance,
      );
    }
  });

  it("gives every statement a source of its own where the Profile has one", () => {
    const statements = chapters.flatMap((chapter) => [
      chapter.title,
      ...(chapter.body ? [chapter.body] : []),
      ...chapter.lessons,
      ...chapter.versions,
      ...chapter.lists.flatMap((list) => list.items),
    ]);
    expect(statements.length).toBeGreaterThan(15);
    expect(statements.filter((s) => !s.source).length).toBeLessThan(
      statements.length / 2,
    );
  });
});

describe("what the story may say", () => {
  const chapters = buildJourney();

  it("adds no claim the Profile view does not already make", () => {
    const known = JSON.stringify(view.sections).toLowerCase();
    for (const chapter of chapters) {
      const texts = [
        chapter.title.text,
        chapter.body?.text,
        ...chapter.lessons.map((l) => l.text),
        ...chapter.versions.map((v) => v.text),
        ...chapter.lists.flatMap((l) => l.items.map((i) => i.text)),
      ];
      for (const text of texts) {
        if (text) expect(known).toContain(text.toLowerCase());
      }
    }
  });

  it("contains no dates", () => {
    expect(JSON.stringify(chapters)).not.toMatch(/\b(19|20)\d{2}\b/);
  });

  it("says plainly that it is not a timeline, once, at the start", () => {
    expect(chapters[0].framing).toEqual([...JOURNEY_FRAMING]);
    expect(chapters[0].framing.join(" ")).toContain(
      "not a chronological timeline",
    );
    expect(
      chapters.slice(1).every((chapter) => chapter.framing.length === 0),
    ).toBe(true);
  });

  it("closes on the thread through the chapters, still as a candidate", () => {
    const closing = chapters.at(-1)!;
    expect(closing.title.text).toBe("Category Integrity");
    expect(closing.body?.text).toBe(chapters[0].body?.text);
    expect(closing.caveat).toBe(
      "Candidate. Not yet confirmed as a registry pattern.",
    );
    expect(closing.lists.map((list) => list.heading)).toEqual([
      "Candidate pattern",
      "Active",
      "Planned",
    ]);
  });

  it("ends somewhere: the closing chapter alone offers destinations", () => {
    expect(chapters.at(-1)!.destinations.map((d) => d.commandId)).toEqual([
      "projects.open",
      "discover.open",
      "profile.open",
    ]);
    expect(
      chapters
        .slice(0, -1)
        .every((chapter) => chapter.destinations.length === 0),
    ).toBe(true);
  });
});

describe("with an incomplete Profile", () => {
  const without = (...ids: string[]) => ({
    ...view,
    sections: view.sections.filter((section) => !ids.includes(section.id)),
  });

  it("tells less, never fails, and never invents", () => {
    expect(buildJourney({ ...view, sections: [] })).toEqual([]);

    const noProgression = buildJourney(without("progression"));
    expect(noProgression.map((chapter) => chapter.kind)).toEqual([
      "opening",
      "closing",
    ]);

    const noPrinciples = buildJourney(without("principles"));
    expect(noPrinciples[0].kind).toBe("scope");
    expect(noPrinciples.every((chapter) => chapter.lessons.length === 0)).toBe(
      true,
    );
    expect(noPrinciples.at(-1)?.kind).toBe("closing");
  });
});
