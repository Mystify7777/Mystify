// @vitest-environment jsdom
import React from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { JourneyApp } from "@/features/journey/journey-app";
import { provenanceLabel } from "@/features/profile/provenance-label";
import { ProfileApp } from "@/features/profile/profile-app";
import {
  buildProfileView,
  type Provenance,
} from "@/features/profile/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(cleanup);

/** Wording that belongs to how the content was authored, not to the visitor. */
const INTERNAL = /Master Context|project\.(?:version|status|id)\b|§\s*\d/;

function provenances(value: unknown, found: Provenance[] = []): Provenance[] {
  if (Array.isArray(value)) value.forEach((item) => provenances(item, found));
  else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (
      (record.kind === "AUTHORED" || record.kind === "REGISTRY") &&
      typeof record.ref === "string"
    ) {
      found.push(record as unknown as Provenance);
    }
    Object.values(record).forEach((item) => provenances(item, found));
  }
  return found;
}

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

describe("provenance wording for visitors", () => {
  it.each([
    [
      { kind: "AUTHORED", ref: "Master Context v2 §5.1" },
      "Authored · owner's words",
    ],
    [
      { kind: "AUTHORED", ref: "Master Context v2 · Appendix" },
      "Authored · owner's words",
    ],
    [
      {
        kind: "AUTHORED",
        ref: "Master Context v2 · Appendix; owner-confirmed 2026-12-14",
      },
      "Authored · owner's words",
    ],
    [
      { kind: "AUTHORED", ref: "Owner confirmation · 2026-12-14" },
      "Authored · owner's words",
    ],
    [
      { kind: "AUTHORED", ref: "Owner-confirmed Instagram profile" },
      "Authored · Instagram profile",
    ],
    [
      {
        kind: "AUTHORED",
        ref: "Naomi's LinkedIn recommendation · cohort contribution summary",
      },
      "Authored · Naomi's LinkedIn recommendation · cohort contribution summary",
    ],
    [
      { kind: "REGISTRY", ref: "project.version · project.status" },
      "Registry · versions and status",
    ],
    [
      { kind: "REGISTRY", ref: "project.status = ACTIVE" },
      "Registry · status: Active",
    ],
    [
      { kind: "REGISTRY", ref: "project.status = PLANNED" },
      "Registry · status: Planned",
    ],
    [{ kind: "REGISTRY", ref: "project.name" }, "Registry · name"],
  ] as [Provenance, string][])("reads %j as %s", (provenance, label) => {
    expect(provenanceLabel(provenance)).toBe(label);
  });

  it("turns every provenance the profile carries into plain words, in every mode", () => {
    for (const mode of MODES) {
      const view = buildProfileView({
        mode,
        intent: null,
        withProvenance: true,
      });
      const all = provenances(view);
      expect(all.length, mode).toBeGreaterThan(10);
      for (const provenance of all) {
        const label = provenanceLabel(provenance);
        expect(label, provenance.ref).not.toMatch(INTERNAL);
        expect(
          label.startsWith(
            provenance.kind === "REGISTRY" ? "Registry · " : "Authored · ",
          ),
        ).toBe(true);
      }
    }
  });

  it("leaves the provenance data itself exactly as authored", () => {
    const all = provenances(
      buildProfileView({
        mode: "engineer",
        intent: null,
        withProvenance: true,
      }),
    ).map((p) => `${p.kind}|${p.ref}`);
    expect(all).toContain("AUTHORED|Master Context v2 §5.1");
    expect(all).toContain("REGISTRY|project.version · project.status");
    expect(
      all.some((entry) => /^REGISTRY\|project\.status = /.test(entry)),
    ).toBe(true);
  });
});

describe("what a visitor reads", () => {
  it("shows no authoring references anywhere in Engineer's Profile", () => {
    render(<ProfileApp mode="engineer" intent={null} navigate={() => {}} />);

    const tags = document.querySelectorAll("[data-provenance]");
    expect(tags.length).toBeGreaterThan(10);
    for (const tag of tags) {
      expect(["AUTHORED", "REGISTRY"]).toContain(
        tag.getAttribute("data-provenance"),
      );
      expect(tag.textContent).toMatch(/^(Authored|Registry) · /);
    }
    expect(document.body.textContent).not.toMatch(INTERNAL);
    expect(document.body.innerHTML).not.toMatch(
      /Master Context|project\.(?:version|status)/,
    );
  });

  it.each(["recruiter", "explorer"] as const)(
    "shows none in %s's Profile either",
    (mode) => {
      render(<ProfileApp mode={mode} intent={null} navigate={() => {}} />);
      expect(document.body.innerHTML).not.toMatch(
        /Master Context|project\.(?:version|status)/,
      );
    },
  );

  it("shows no authoring references in the Journey, and still gives every statement its source", () => {
    render(<JourneyApp />);

    const sources = document.querySelectorAll("[data-source]");
    expect(sources).toHaveLength(33);
    for (const source of sources) {
      expect(source.textContent).toMatch(/^(Authored|Registry) · /);
    }
    expect(document.body.innerHTML).not.toMatch(
      /Master Context|project\.(?:version|status)|§\s*\d/,
    );
  });
});
