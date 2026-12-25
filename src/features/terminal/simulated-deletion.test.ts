// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELETED_HELP,
  DELETED_MESSAGE,
  SIMULATED_DELETION_KEY,
  clearSimulatedDeletion,
  isDeletionCommand,
  isSimulatedDeletion,
  runRecoveryCommand,
  setSimulatedDeletion,
} from "@/features/terminal/simulated-deletion";

afterEach(() => {
  clearSimulatedDeletion();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("the trigger", () => {
  it("is exactly sudo rm -rf, with the classic root target allowed", () => {
    for (const typed of ["sudo rm -rf", "  SUDO   rm  -rf ", "sudo rm -rf /"])
      expect(isDeletionCommand(typed), typed).toBe(true);
  });

  it("is nothing else, so no other target or command can start it", () => {
    for (const typed of [
      "",
      "sudo",
      "rm -rf",
      "sudo rm",
      "sudo rm -rf ~",
      "sudo rm -rf /etc",
      "sudo rm -rf / --no-preserve-root",
      "sudo rm -rf; help",
      "echo sudo rm -rf",
    ])
      expect(isDeletionCommand(typed), typed).toBe(false);
  });
});

describe("the flag", () => {
  it("lives under one Observatory key and survives a fresh read", () => {
    expect(isSimulatedDeletion()).toBe(false);
    setSimulatedDeletion();
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBe("1");
    expect(isSimulatedDeletion()).toBe(true);
  });

  it("is lowered by removing that key alone", () => {
    window.localStorage.setItem("observatory.mode", "explorer");
    window.localStorage.setItem("observatory.motion", "reduced");
    window.localStorage.setItem("mystify-observatory:visits", "7");
    window.localStorage.setItem("unrelated", "keep");

    setSimulatedDeletion();
    clearSimulatedDeletion();

    expect(isSimulatedDeletion()).toBe(false);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();
    expect(window.localStorage.getItem("observatory.mode")).toBe("explorer");
    expect(window.localStorage.getItem("observatory.motion")).toBe("reduced");
    expect(window.localStorage.getItem("mystify-observatory:visits")).toBe("7");
    expect(window.localStorage.getItem("unrelated")).toBe("keep");
  });

  it("announces a change so the gate can swap screens", () => {
    const heard = vi.fn();
    window.addEventListener("observatory:deletion-change", heard);
    setSimulatedDeletion();
    clearSimulatedDeletion();
    window.removeEventListener("observatory:deletion-change", heard);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("still works for this visit when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    setSimulatedDeletion();
    expect(isSimulatedDeletion()).toBe(true);
  });
});

describe("the recovery commands", () => {
  it("answers help with exactly the recovery message", () => {
    expect(runRecoveryCommand("help").lines).toEqual([DELETED_HELP]);
    expect(DELETED_HELP).toBe(
      "I can't help you anymore, If you regret, you can reset.",
    );
    expect(DELETED_MESSAGE).toBe(
      "Observatory deleted! Regret it? You can reset.",
    );
  });

  it("runs regret-reset, and nothing else", () => {
    expect(runRecoveryCommand("regret-reset").reset).toBe(true);
    for (const typed of [
      "status",
      "projects",
      "open profile",
      "sudo rm -rf",
      "help me",
      "reset",
    ]) {
      const result = runRecoveryCommand(typed);
      expect(result.reset, typed).toBeUndefined();
      expect(result.lines.join(" "), typed).toMatch(/Unavailable/);
    }
  });
});
