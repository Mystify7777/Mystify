// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CertificationsApp } from "@/features/certifications/certifications-app";
import { credentials } from "@/data/certifications/data";
import {
  ORIGIN_LABEL,
  PROVENANCE_LABEL,
} from "@/features/certifications/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(cleanup);

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const renderApp = (mode: ObservatoryMode) =>
  render(<CertificationsApp mode={mode} intent={null} navigate={() => {}} />);

describe("Credentials App", () => {
  it.each(MODES)("lists SIH 2024 Grand Finale participation in %s", (mode) => {
    renderApp(mode);
    const sih = document.querySelector("[data-credential='sih-2024']")!;
    expect(sih.textContent).toContain("Smart India Hackathon 2024");
    expect(sih.textContent).toContain("Software Grand Finale Participant");
    expect(document.querySelectorAll("[data-credential]")).toHaveLength(1);
  });

  it.each(MODES)("does not repeat Profile's Hacktoberfest in %s", (mode) => {
    renderApp(mode);
    expect(document.body.textContent).not.toMatch(/hacktoberfest/i);
  });

  it.each(MODES)("shows the certificate reference in %s", (mode) => {
    renderApp(mode);
    const verified = document.querySelector("[data-verification='verified']")!;
    expect(verified.textContent).toContain(
      "SIH 2024 Software Grand Finale participation certificate",
    );
    expect(
      verified.querySelector('a[href*="139ZzkT9hDtwP8b4AkRgVIGYmCNS74aP1"]'),
    ).toBeTruthy();
    expect(
      document.querySelector("[data-verification='unverified']"),
    ).toBeNull();
  });

  it("shows no invented counts, ranks or links", () => {
    renderApp("engineer");
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(
      /winner|rank|first place|\d+\s+(PRs|pull requests)/i,
    );
  });

  it("keeps depth in the lens: history in Explorer, provenance in Engineer only", () => {
    renderApp("recruiter");
    expect(document.body.textContent).not.toContain("Source: stated");
    expect(document.querySelector("[data-provenance]")).toBeNull();
    cleanup();

    renderApp("explorer");
    expect(screen.getAllByText(ORIGIN_LABEL).length).toBe(1);
    expect(document.querySelector("[data-group='competition']")).toBeTruthy();
    expect(document.querySelector("[data-provenance]")).toBeNull();
    cleanup();

    renderApp("engineer");
    expect(
      document.querySelectorAll("[data-provenance='AUTHORED']").length,
    ).toBe(1);
    expect(document.body.textContent).toContain("verification reference");
  });

  it.each(["recruiter", "explorer", "engineer"] as const)(
    "%s: shows no authoring-document text, and keeps the source in the data",
    (mode) => {
      renderApp(mode);
      const text = document.body.textContent ?? "";
      expect(text).not.toMatch(/Master Context|Recorded in|Appendix|AUTHORED/);
      expect(text).not.toMatch(/\bkind\b|\bid sih/);

      const tag = document.querySelector("[data-provenance]");
      if (mode === "engineer") {
        expect(tag?.textContent).toBe(PROVENANCE_LABEL.AUTHORED);
        expect(tag?.outerHTML).not.toContain("Master Context");
      } else {
        expect(tag).toBeNull();
      }
    },
  );

  it("keeps the credential's own source in the data", () => {
    expect(credentials.every((c) => c.source.trim().length > 0)).toBe(true);
  });
});
