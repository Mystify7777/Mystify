// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CertificationsApp } from "@/features/certifications/certifications-app";
import { UNVERIFIED_NOTE } from "@/features/certifications/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(cleanup);

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const renderApp = (mode: ObservatoryMode) =>
  render(<CertificationsApp mode={mode} intent={null} navigate={() => {}} />);

describe("Credentials App", () => {
  it.each(MODES)("lists the SIH 2024 finalist record in %s", (mode) => {
    renderApp(mode);
    const sih = document.querySelector("[data-credential='sih-2024']")!;
    expect(sih.textContent).toContain("Smart India Hackathon 2024");
    expect(sih.textContent).toContain("Finalist");
    expect(document.querySelectorAll("[data-credential]")).toHaveLength(1);
  });

  it.each(MODES)("does not repeat Profile's Hacktoberfest in %s", (mode) => {
    renderApp(mode);
    expect(document.body.textContent).not.toMatch(/hacktoberfest/i);
  });

  it.each(MODES)("states missing verification honestly in %s", (mode) => {
    renderApp(mode);
    const rows = document.querySelectorAll("[data-verification='unverified']");
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain(UNVERIFIED_NOTE);
    expect(document.querySelector("[data-verification='verified']")).toBeNull();
    expect(document.querySelector("a")).toBeNull();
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
    expect(document.body.textContent).not.toContain("Recorded in");
    expect(document.querySelector("[data-provenance]")).toBeNull();
    cleanup();

    renderApp("explorer");
    expect(screen.getAllByText(/Recorded in Master Context v2/).length).toBe(1);
    expect(document.querySelector("[data-group='competition']")).toBeTruthy();
    expect(document.querySelector("[data-provenance]")).toBeNull();
    cleanup();

    renderApp("engineer");
    expect(
      document.querySelectorAll("[data-provenance='AUTHORED']").length,
    ).toBe(1);
    expect(document.body.textContent).toContain("reference none");
  });
});
