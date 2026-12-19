// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EngineRoom } from ".";
import {
  engineRoomSources,
  inspect,
  LEVELS,
  patternLinks,
  type EngineRoomSources,
} from "./model";

afterEach(cleanup);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const selected = () =>
  (screen.getByRole("combobox") as HTMLSelectElement).value;

describe("Engine Room", () => {
  it("offers the ladder in order and says what is missing", () => {
    render(<EngineRoom initialProjectId="halotask" />);
    LEVELS.forEach((level, index) => press(`${index + 1}. ${level}`));
    expect(screen.getByText(/No tradeoffs are recorded/)).toBeTruthy();
    expect(screen.getByText(/treat this as a candidate/)).toBeTruthy();
  });

  it("claims a basis only when the record supports it", () => {
    // Fixtures only: the real registry has no observation or tradeoff records.
    const observation = (collectionMethod?: "MANUAL" | "DERIVED") => ({
      id: collectionMethod ?? "none",
      type: "note",
      primarySubject: { type: "PROJECT", id: "devlens" },
      observer: { type: "INSPECTOR" as const, id: "fixture" },
      timestamp: "2026-01-01",
      scope: "fixture",
      provenance: collectionMethod && {
        origin: "fixture",
        collectionMethod,
        generatedBy: { type: "INSPECTOR" as const, id: "fixture" },
      },
    });
    const tradeoff = {
      id: "devlens:t",
      name: "Legacy",
      summary: "No decision field",
    };
    const sources: EngineRoomSources = {
      ...engineRoomSources,
      getObservationsByProject: () => [
        observation("MANUAL"),
        observation("DERIVED"),
        observation(),
      ],
      getTradeoffsByProject: (id) =>
        id === "devlens"
          ? [tradeoff, { ...tradeoff, id: "devlens:d", decision: "Chosen" }]
          : [],
    };
    const project = engineRoomSources.getProject("devlens")!;
    const bases = (level: "History" | "Tradeoffs") =>
      inspect(project, level, sources).map((item) => item.bases);
    expect(bases("History")).toEqual([
      ["Observed"],
      ["Modeled"],
      ["Basis not recorded"],
    ]);
    expect(bases("Tradeoffs")).toEqual([
      ["Basis not recorded"],
      ["Authored decision"],
    ]);

    const pattern = {
      id: "p",
      name: "P",
      source: "MANUAL" as const,
      strength: 1,
      derivedFrom: { tradeoffs: ["devlens:d", "gone"] },
    };
    expect(
      patternLinks(pattern, sources).map((link) => link.projectId),
    ).toEqual(["devlens"]);
  });

  it("walks the AquaVeda version chain", () => {
    render(<EngineRoom initialProjectId="aquaveda-v1" />);
    press("3. History");
    press(/v2 AquaVeda/);
    expect(selected()).toBe("aquaveda-v2");
  });

  it("follows recorded pattern evidence to its project", () => {
    // Fixture only: the real registry links no evidence to a pattern yet.
    const pattern = {
      id: "fixture",
      name: "Fixture",
      source: "MANUAL" as const,
      strength: 1,
      projects: ["devlens"],
    };
    render(
      <EngineRoom
        sources={{ ...engineRoomSources, getPatterns: () => [pattern] }}
      />,
    );
    press("By project");
    press(/: project$/);
    expect(selected()).toBe("devlens");
  });

  it("shows the module map only for a project whose code was read", () => {
    const { unmount } = render(<EngineRoom initialProjectId="cybershield" />);
    expect(screen.getByLabelText("Module map")).toBeTruthy();
    unmount();
    render(<EngineRoom initialProjectId="sweety" />);
    expect(screen.queryByLabelText("Module map")).toBeNull();
  });

  it("offers a drill-down only where a project has more than one map", () => {
    const { container, unmount } = render(
      <EngineRoom initialProjectId="devlens" />,
    );
    const tab = (name: string) => screen.getByRole("button", { name });
    const files = () =>
      container.querySelectorAll("[data-module-map-graph] [data-module]")
        .length;
    expect(tab("Workspace").getAttribute("aria-pressed")).toBe("true");
    expect(files()).toBe(7);
    press("@devlens/panel");
    expect(tab("@devlens/panel").getAttribute("aria-pressed")).toBe("true");
    expect(files()).toBe(18);
    unmount();
    render(<EngineRoom initialProjectId="cybershield" />);
    expect(screen.queryByRole("group", { name: "Module map of" })).toBeNull();
  });

  it("outlines the files the open investigation step cites on the module map", () => {
    const { container } = render(<EngineRoom initialProjectId="cybershield" />);
    const cited = () =>
      [...container.querySelectorAll("[data-module][data-cited]")]
        .map((node) => node.getAttribute("data-module"))
        .sort();
    expect(cited()).toEqual([]); // the investigation is closed
    press("Open investigation");
    // Step 1 cites reportBuilder and networkUtils.
    expect(cited()).toEqual(["networkUtils", "reportBuilder"]);
    fireEvent.click(screen.getAllByRole("button", { name: "Next step" })[0]!);
    expect(cited()).toEqual([
      "domainSignal",
      "headerSignal",
      "reputationSignal",
      "sslSignal",
    ]);
  });

  it("outlines nothing while the investigation is closed", () => {
    const { container } = render(<EngineRoom initialProjectId="halotask" />);
    expect(container.querySelector("[data-module][data-cited]")).toBeNull();
    press("Open investigation");
    expect(container.querySelector("[data-module][data-cited]")).not.toBeNull();
    press("Close investigation");
    expect(container.querySelector("[data-module][data-cited]")).toBeNull();
  });

  it("names the cited files that are on the map and scrolls the map into view", () => {
    // jsdom has no scrollIntoView: stand one in for this test, then put things back.
    const original = Element.prototype.scrollIntoView;
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this);
    };
    try {
      const { container } = render(
        <EngineRoom initialProjectId="cybershield" />,
      );
      press("Open investigation");
      const shown = container.querySelector("[data-step]:not([hidden])")!;
      expect(shown.textContent).toMatch(
        /On the module map: (reportBuilder, networkUtils|networkUtils, reportBuilder)\./,
      );
      fireEvent.click(shown.querySelector("button")!);
      expect(scrolled).toHaveLength(1);
      expect(
        scrolled[0]!.contains(container.querySelector("[data-module-map]")),
      ).toBe(true);
    } finally {
      if (original) Element.prototype.scrollIntoView = original;
      else
        delete (Element.prototype as { scrollIntoView?: unknown })
          .scrollIntoView;
    }
  });
});
