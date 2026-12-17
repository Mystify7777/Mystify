// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppIntent } from "@/components/shell/apps/contract";
import { EngineRoom } from ".";
import { inspect, inspectionRecord, engineRoomSources } from "./model";

afterEach(cleanup);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const selected = () =>
  (screen.getByRole("combobox") as HTMLSelectElement).value;
const intent = (kind: string, id: string) =>
  ({ target: { kind, id } }) as unknown as AppIntent;

describe("Engine Room as the shell's window", () => {
  it("lands on a project that has an investigation, with it open", () => {
    render(<EngineRoom />);
    press("By project");
    expect(selected()).toBe("halotask");
    expect(
      screen
        .getByRole("button", { name: "Close investigation" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("starts where the shell points it, and not on the default", () => {
    render(
      <EngineRoom
        intent={intent("tradeoff", "aquaveda-v2:tradeoff-new-repository")}
      />,
    );
    expect(selected()).toBe("aquaveda-v2");
    expect(
      screen
        .getByRole("button", { name: "5. Tradeoffs" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "Open investigation" }),
    ).toBeTruthy(); // present, but not auto-opened
  });

  it("follows a new request from the shell, and records where it came from", () => {
    const { rerender } = render(
      <EngineRoom intent={intent("project", "devlens")} />,
    );
    expect(selected()).toBe("devlens");
    rerender(
      <EngineRoom
        intent={intent(
          "constraint",
          "cybershield:constraint-passive-trustscan",
        )}
      />,
    );
    expect(selected()).toBe("cybershield");
    press(/^Back to DevLens/);
    expect(selected()).toBe("devlens");
  });

  it("reports a project change to the shell, once, and does not loop on the echo", () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <EngineRoom
        intent={intent("project", "devlens")}
        onNavigate={onNavigate}
      />,
    );
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "cybershield" },
    });
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith({
      target: { kind: "project", id: "cybershield" },
    });
    // The shell stores that intent and hands it back.
    rerender(
      <EngineRoom
        intent={intent("project", "cybershield")}
        onNavigate={onNavigate}
      />,
    );
    expect(selected()).toBe("cybershield");
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /^Back to/ })).not.toBeNull();
  });

  it("changing the rung is not reported, because the shell stores only the project", () => {
    const onNavigate = vi.fn();
    render(<EngineRoom onNavigate={onNavigate} />);
    press("By project");
    onNavigate.mockClear();
    press("5. Tradeoffs");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("offers to open the project in the shared Projects window", () => {
    const onOpenProject = vi.fn();
    render(
      <EngineRoom initialProjectId="devlens" onOpenProject={onOpenProject} />,
    );
    press("Open DevLens in Projects");
    expect(onOpenProject).toHaveBeenCalledWith("devlens");
  });

  it("lists where investigations exist, from a project without one", () => {
    render(<EngineRoom initialProjectId="sweety" />);
    expect(
      screen.getByText(/No investigation has been written for Sweety/),
    ).toBeTruthy();
    const written = within(
      screen.getByRole("region", { name: "Investigations" }),
    );
    fireEvent.click(written.getByRole("button", { name: "AquaVeda v2" }));
    expect(selected()).toBe("aquaveda-v2");
  });
});

describe("what the page lays bare", () => {
  it("embeds every rung of the project, with blanks stated as null", () => {
    render(<EngineRoom initialProjectId="aquaveda-v1" />);
    const data = JSON.parse(
      document.querySelector("script[data-engine-room-record]")!.textContent!,
    );
    expect(data.schema).toBe("mystify.engine-room/1");
    expect(Object.keys(data.levels)).toEqual([
      "Structure",
      "State",
      "History",
      "Constraints",
      "Tradeoffs",
    ]);
    const architecture = data.levels.Structure[0].fields;
    expect(architecture["Components and module boundaries"]).toBeNull();
    expect(data.levels.Tradeoffs).toEqual([]);
    expect(
      data.levels.Structure.map((e: { title: string }) => e.title),
    ).toContain("Lineage");
  });

  it("folds unrecorded fields into one line but keeps them in the page", () => {
    render(<EngineRoom initialProjectId="aquaveda-v1" />);
    const card = document.querySelector(
      "[data-entry='aquaveda-v1:architecture']",
    )!;
    const folded = card.querySelector("details[data-not-recorded]")!;
    expect(folded.textContent).toContain("Components and module boundaries");
    expect(folded.hasAttribute("open")).toBe(false);
    expect(card.querySelector("dl")?.textContent).not.toContain(
      "Components and module boundaries",
    );
  });
});

describe("evidence labels", () => {
  const labels = (projectId: string, level: "Tradeoffs" | "Constraints") =>
    Object.fromEntries(
      inspect(
        engineRoomSources.getProject(projectId)!,
        level,
        engineRoomSources,
      ).map((entry) => [entry.id, entry.bases]),
    );

  it("takes each record's label from its own recorded basis", () => {
    expect(labels("cybershield", "Tradeoffs")).toMatchObject({
      "cybershield:tradeoff-ai-service": [
        "Authored decision",
        "Verified implementation",
      ],
      "cybershield:tradeoff-process-local-worker": [
        "Verified implementation",
        "Intended architecture",
      ],
    });
    expect(labels("cybershield", "Constraints")).toEqual({
      "cybershield:constraint-passive-trustscan": ["Authored decision"],
    });
    expect(
      labels("devlens", "Tradeoffs")["devlens:tradeoff-sync-event-bus"],
    ).toEqual(["Authored decision"]);
  });

  it("never reads a label out of a record's prose", () => {
    const sources = {
      ...engineRoomSources,
      getTradeoffsByProject: () => [
        { id: "x:t", name: "T", summary: "Evidence: authored decision (ADR)." },
      ],
    };
    const entries = inspect(
      engineRoomSources.getProject("devlens")!,
      "Tradeoffs",
      sources,
    );
    expect(entries[0].bases).toEqual(["Basis not recorded"]);
  });

  it("shows the labels on the cards", () => {
    render(<EngineRoom initialProjectId="cybershield" />);
    press("5. Tradeoffs");
    const card = document.querySelector(
      "[data-entry='cybershield:tradeoff-process-local-worker']",
    )!;
    expect(card.getAttribute("data-basis")).toBe(
      "Verified implementation, Intended architecture",
    );
    expect(card.textContent).toContain("planned and NOT implemented");
  });

  it("has a record that matches what the ladder shows", () => {
    const project = engineRoomSources.getProject("devlens")!;
    const record = inspectionRecord(project, engineRoomSources);
    expect(record.levels.Tradeoffs).toHaveLength(
      inspect(project, "Tradeoffs", engineRoomSources).length,
    );
  });
});
