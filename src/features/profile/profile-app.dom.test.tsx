// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { AppIntent } from "@/components/shell/apps/contract";
import { PROFILE_LINKS } from "@/data/profile/links";
import { RecruiterDashboard } from "@/features/recruiter/recruiter-dashboard";
import { PROFILE_DEPTH } from "@/features/profile/depth";
import { ProfileApp } from "@/features/profile/profile-app";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(cleanup);

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const renderProfile = (
  mode: ObservatoryMode,
  intent: AppIntent | null = null,
) => render(<ProfileApp mode={mode} intent={intent} navigate={() => {}} />);

const sectionIds = () =>
  Array.from(document.querySelectorAll("[data-section]")).map((el) =>
    el.getAttribute("data-section"),
  );

/** Lowercase letters and digits only, so wording differences in spacing and punctuation cannot hide a repeat. */
const normalize = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]/g, "");

describe("Profile App: lenses", () => {
  it.each(MODES)("renders the %s lens in its declared order", (mode) => {
    renderProfile(mode);
    // Explorer's Journey link only appears once the Journey app is registered
    // (see the Journey link tests), so a bare Profile has no dead button.
    expect(sectionIds()).toEqual(
      PROFILE_DEPTH[mode].sections.filter(
        (id) => id !== "journey" || mode === "recruiter",
      ),
    );
    expect(
      document.querySelector("[data-app='profile']")?.getAttribute("data-mode"),
    ).toBe(mode);
  });

  it("shows the same name and education in every mode", () => {
    const seen = MODES.map((mode) => {
      const { container, unmount } = renderProfile(mode);
      const header = container.querySelector("header")!;
      const facts = [
        header.querySelector("h2")?.textContent,
        header.querySelector("p:not([data-provenance]):not(:first-child)")
          ?.textContent,
      ];
      unmount();
      return facts;
    });
    expect(seen[1]).toEqual(seen[0]);
    expect(seen[2]).toEqual(seen[0]);
    expect(seen[0][0]).toBe("Aryan Kumar");
    expect(seen[0][1]).toContain(
      "Bengal College of Engineering and Technology",
    );
  });

  it("names the lens differently while keeping one component", () => {
    renderProfile("explorer");
    expect(screen.getByText("Profile", { selector: "p" })).toBeTruthy();
  });
});

describe("Profile App: no repetition of the dashboard card", () => {
  it.each(MODES)("repeats nothing the card says (%s)", (mode) => {
    const card = render(<RecruiterDashboard />);
    const cardSentences = Array.from(
      card.container.querySelectorAll("[data-module='profile'] *"),
    )
      .filter((el) => el.children.length === 0)
      .map((el) => normalize(el.textContent ?? ""))
      .filter((text) => text.length >= 20);
    card.unmount();
    expect(cardSentences.length).toBeGreaterThan(3);

    const { container } = renderProfile(mode);
    const profileText = normalize(container.textContent ?? "");
    for (const sentence of cardSentences) {
      expect(profileText.includes(sentence), sentence).toBe(false);
    }
  });

  it("does not show the credentials line or quick-signal counts", () => {
    const { container } = renderProfile("recruiter");
    expect(container.textContent).not.toMatch(/CGPA|8\.52|SIH/);
    expect(container.textContent).not.toMatch(/Quick signals/i);
  });
});

describe("Profile App: content", () => {
  it("shows registry-derived direction, including planned work separately", () => {
    renderProfile("recruiter");
    const direction = document.querySelector("[data-section='direction']")!;
    expect(
      within(direction as HTMLElement).getByText("AquaVeda v2"),
    ).toBeTruthy();
    expect(within(direction as HTMLElement).getByText("Planned")).toBeTruthy();
    expect(
      within(direction as HTMLElement).getByText("Good Finds"),
    ).toBeTruthy();
  });

  it("shows recognition the card does not carry", () => {
    renderProfile("recruiter");
    expect(screen.getByText("500+ LeetCode problems solved")).toBeTruthy();
  });

  it("shows contributions in their own section, apart from recognition", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      const { unmount } = renderProfile(mode);
      const contributions = document.querySelector(
        "[data-section='contributions']",
      ) as HTMLElement;
      const recognition = document.querySelector(
        "[data-section='recognition']",
      ) as HTMLElement;
      expect(
        within(contributions).getByText(/Hacktoberfest contributor/),
      ).toBeTruthy();
      expect(within(contributions).getByText(/since 2023/)).toBeTruthy();
      expect(within(recognition).queryByText(/Hacktoberfest/)).toBeNull();
      unmount();
    }
  });

  it("shows contribution provenance in Engineer only", () => {
    renderProfile("recruiter");
    expect(
      document.querySelector(
        "[data-section='contributions'] [data-provenance]",
      ),
    ).toBeNull();
    cleanup();
    renderProfile("engineer");
    expect(
      document.querySelector(
        "[data-section='contributions'] [data-provenance='AUTHORED']",
      ),
    ).toBeTruthy();
  });

  it("shows the candidate pattern as not yet in the registry (Explorer)", () => {
    renderProfile("explorer");
    const candidate = document.querySelector("[data-candidate]")!;
    expect(candidate.textContent).toContain("not yet in the registry");
  });

  it("says what the identity is not, in every mode, tagged in Engineer only", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      renderProfile(mode);
      const line = document.querySelector("[data-distinction]")!;
      expect(line.textContent).toContain(
        "not separation of concerns for maintainability",
      );
      expect(line.querySelector("[data-provenance]") !== null).toBe(
        mode === "engineer",
      );
      cleanup();
    }
  });

  it("tells assistive technology that links open a new tab, and tags them in Engineer", () => {
    renderProfile("engineer");
    const links = within(
      document.querySelector("[data-section='links']") as HTMLElement,
    ).getAllByRole("link");
    for (const link of links) {
      expect(link.textContent).toContain("(opens in a new tab)");
    }
    expect(
      document.querySelectorAll("[data-section='links'] [data-provenance]"),
    ).toHaveLength(links.length);
  });

  it("renders every external link from the one central list", () => {
    renderProfile("explorer");
    const links = within(
      document.querySelector("[data-section='links']") as HTMLElement,
    ).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      PROFILE_LINKS.map((l) => l.href),
    );
    for (const link of links) {
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("target")).toBe("_blank");
    }
  });
});

describe("Profile App: claims and status", () => {
  it.each(MODES)(
    "shows the engineering identity as a candidate (%s)",
    (mode) => {
      const { container } = renderProfile(mode);
      const identity = container.querySelector("[data-identity-status]")!;
      expect(identity.getAttribute("data-identity-status")).toBe("candidate");
      expect(identity.textContent).toBe("Category Integrity");
      expect(container.textContent).toContain(
        "Candidate. Not yet confirmed as a registry pattern.",
      );
    },
  );

  it.each(MODES)("shows no registry pattern ID or strength (%s)", (mode) => {
    const { container } = renderProfile(mode);
    expect(container.textContent).not.toMatch(/pat-\d|strength/i);
  });

  it.each(["explorer", "engineer"] as const)(
    "describes the progression without calling it evidence (%s)",
    (mode) => {
      renderProfile(mode);
      const progression = document.querySelector(
        "[data-section='progression']",
      )!;
      expect(progression.textContent).not.toMatch(
        /counts as evidence|is evidence|as evidence|top-down|emerged/i,
      );
      expect(progression.textContent).toContain("Scope progression");
    },
  );
});

describe("Profile App: anatomy", () => {
  it.each(["recruiter", "explorer"] as const)(
    "shows no provenance tags in %s",
    (mode) => {
      renderProfile(mode);
      expect(document.querySelectorAll("[data-provenance]")).toHaveLength(0);
      expect(document.querySelector("[data-section='node']")).toBeNull();
    },
  );

  it("tags statements and lists node references in Engineer", () => {
    renderProfile("engineer");
    const kinds = new Set(
      Array.from(document.querySelectorAll("[data-provenance]")).map((el) =>
        el.getAttribute("data-provenance"),
      ),
    );
    expect(kinds).toEqual(new Set(["AUTHORED", "REGISTRY"]));
    expect(
      document.querySelector("[data-reference^='project:']"),
    ).not.toBeNull();
    expect(document.querySelector("[data-reference^='pattern']")).toBeNull();
    expect(screen.getByText(/not graph edges/)).toBeTruthy();
  });
});

describe("Profile App: linked in from another app", () => {
  it("shows what a project says about the engineer", () => {
    renderProfile("recruiter", {
      target: { kind: "project", id: "aquaveda-v1" },
    });
    const focus = document.querySelector("[data-focus='project']")!;
    expect(focus.getAttribute("data-focus-id")).toBe("aquaveda-v1");
    expect(focus.textContent).toContain("Coordinated Systems");
    expect(focus.textContent).toContain("Community level");
    expect(focus.textContent).toContain(
      "AquaVeda taught: separate kinds of information before implementing them",
    );
  });

  it("says so plainly when no lesson is recorded for a project", () => {
    renderProfile("explorer", { target: { kind: "project", id: "shopstock" } });
    const focus = document.querySelector("[data-focus='project']")!;
    expect(focus.textContent).toContain("Event-Sourced Inventory");
    expect(focus.textContent).toContain(
      "No working lesson has been recorded for this project.",
    );
  });

  it("does not focus a pattern, and says so", () => {
    renderProfile("engineer", { target: { kind: "pattern", id: "pat-01" } });
    expect(document.querySelector("[data-focus]")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(
      "Profile does not show pattern links.",
    );
  });

  it("announces an unknown target and still shows the profile", () => {
    renderProfile("recruiter", { target: { kind: "project", id: "nope" } });
    expect(screen.getByRole("status").textContent).toBe(
      "This project is not in the registry.",
    );
    expect(document.querySelector("[data-focus]")).toBeNull();
    expect(sectionIds()).toEqual(PROFILE_DEPTH.recruiter.sections);
  });

  it("shows no notice when nothing was requested", () => {
    renderProfile("recruiter");
    expect(screen.queryByRole("status")).toBeNull();
  });
});
