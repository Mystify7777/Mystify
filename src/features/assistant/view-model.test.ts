import { describe, expect, it } from "vitest";
import type { CommandAction } from "@/components/shell/types";
import { GUIDE_CONTENT } from "@/features/assistant/content";
import { buildAssistantView } from "@/features/assistant/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const cmd = (
  id: string,
  extra: Partial<CommandAction> = {},
): CommandAction => ({ id, label: `Open ${id}`, execute: () => {}, ...extra });

const ALL = [
  "projects.open",
  "profile.open",
  "certifications.open",
  "discover.open",
  "journey.open",
  "lab.open",
  "terminal.open",
  "engine-room.open",
].map((id) => cmd(id));

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

describe("buildAssistantView", () => {
  it("offers only destinations whose command exists, in the guide's order", () => {
    const view = buildAssistantView("explorer", [
      cmd("lab.open"),
      cmd("discover.open"),
    ]);
    expect(view.stops.map((s) => s.id)).toEqual(["discover.open", "lab.open"]);
  });

  it("uses the shell's own label for a destination", () => {
    const view = buildAssistantView("explorer", [
      cmd("discover.open", { label: "Open Discover" }),
    ]);
    expect(view.stops[0]?.label).toBe("Open Discover");
  });

  it("skips a command that is listed but unavailable", () => {
    const view = buildAssistantView("engineer", [
      cmd("engine-room.open", { unavailable: "locked" }),
      cmd("projects.open"),
    ]);
    expect(view.stops.map((s) => s.id)).toEqual(["projects.open"]);
  });

  it("links the resume in Recruiter only", () => {
    const resume = (mode: ObservatoryMode) =>
      buildAssistantView(mode, ALL).stops.find((s) => s.id === "resume");
    expect(resume("recruiter")?.href).toBe("/resume.pdf");
    expect(resume("explorer")).toBeUndefined();
    expect(resume("engineer")).toBeUndefined();
  });

  it("falls back to the most bounded mode when none is chosen", () => {
    expect(buildAssistantView(null, ALL).mode).toBe("recruiter");
  });

  it("selects a known question and ignores an unknown one", () => {
    expect(buildAssistantView("explorer", ALL, "journey").selected?.id).toBe(
      "journey",
    );
    expect(buildAssistantView("explorer", ALL, "gone").selected).toBeNull();
    expect(buildAssistantView("explorer", ALL, "").selected).toBeNull();
  });

  it("reports the mode's real window limit and dock behaviour", () => {
    const value = (mode: ObservatoryMode, label: string) =>
      buildAssistantView(mode, ALL).facts.find((f) => f.label === label)?.value;
    expect(value("recruiter", "Windows at once")).toBe("2");
    expect(value("engineer", "Windows at once")).toBe("4");
    expect(value("recruiter", "Dock order")).toBe("Fixed");
    expect(value("explorer", "Dock order")).toBe("Alt + arrow keys");
  });
});

describe("guide content", () => {
  it.each(MODES)(
    "%s: question ids are unique and every text is filled",
    (m) => {
      const { questions, destinations } = GUIDE_CONTENT[m];
      const ids = questions.map((q) => q.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const q of questions) {
        expect(q.question.trim()).not.toBe("");
        expect(q.answer.trim()).not.toBe("");
      }
      for (const d of destinations) expect(d.why.trim()).not.toBe("");
    },
  );

  it.each(MODES)("%s: says plainly that live chat is not connected", (m) => {
    const chat = GUIDE_CONTENT[m].questions.find((q) => q.id === "live-chat");
    expect(chat?.answer).toMatch(/^Not yet\./);
  });
});
