// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useObservatoryStore } from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const reset = () =>
  act(() =>
    useObservatoryStore.setState({
      mode: "engineer",
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );

const open = async () => {
  window.localStorage.setItem("observatory.mode", "engineer");
  reset();
  render(<ObservatoryShell />);
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole("navigation", { name: "Applications" })).getByRole(
      "button",
      { name: "Engine Room" },
    ),
  );
  return user;
};
const room = () => within(screen.getByRole("region", { name: "Engine Room" }));
const project = () => (room().getByRole("combobox") as HTMLSelectElement).value;

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset();
});

describe("Engine Room in the Engineer shell", () => {
  it("opens from the dock onto the ladder and an open investigation", async () => {
    await open();

    expect(
      room().getByRole("navigation", { name: "Inspection ladder" }),
    ).toBeTruthy();
    expect(
      room()
        .getByRole("navigation", { name: "Inspection ladder" })
        .querySelectorAll("button"),
    ).toHaveLength(5);
    expect(
      room().getByRole("heading", { name: "The queue is a promise" }),
    ).toBeTruthy();
    expect(
      room().getByRole("button", { name: "Close investigation" }),
    ).toBeTruthy();
  });

  it("lets a visitor reach AquaVeda v0 → v1 → v2 without flattening them", async () => {
    const user = await open();
    await user.selectOptions(room().getByRole("combobox"), "aquaveda-v0");

    const compare = room().getByRole("table");
    expect(
      [...compare.querySelectorAll("th[data-version]")].map((th) =>
        th.getAttribute("data-version"),
      ),
    ).toEqual(["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]);

    await user.click(
      within(room().getByRole("navigation", { name: "Versions" })).getByRole(
        "button",
        { name: /^v1/ },
      ),
    );
    expect(project()).toBe("aquaveda-v1");
    await user.click(room().getByRole("button", { name: "3. History" }));
    expect(room().getByText(/Recorded evolution/)).toBeTruthy();
    expect(room().getByText(/No observations are recorded/)).toBeTruthy();
  });

  it("returns to the same project after the window is closed and reopened", async () => {
    const user = await open();
    await user.selectOptions(room().getByRole("combobox"), "devlens");
    await user.click(screen.getByRole("button", { name: "Close Engine Room" }));
    expect(screen.queryByRole("region", { name: "Engine Room" })).toBeNull();

    await user.click(
      within(
        screen.getByRole("navigation", { name: "Applications" }),
      ).getByRole("button", { name: "Engine Room" }),
    );

    expect(project()).toBe("devlens");
  });

  it("opens the project in the shared Projects window", async () => {
    const user = await open();
    await user.selectOptions(room().getByRole("combobox"), "devlens");

    await user.click(
      room().getByRole("button", { name: "Open DevLens in Projects" }),
    );

    expect(
      useObservatoryStore
        .getState()
        .windows.some((item) => item.id === "projects" && item.isOpen),
    ).toBe(true);
  });
});
