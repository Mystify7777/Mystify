// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { MODE_INTRO_KEYS } from "@/features/observatory-boot/boot-state";
import { useObservatoryStore } from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

// jsdom has no layout: chapters are 1000px tall, stacked from the top, and the
// Journey scrolls them past a middle line.
const scrollTo = vi.fn();
const scrolled = new WeakMap<object, number>();
const story = () => screen.getByRole("region", { name: "Journey story" });

function mockLayout() {
  scrollTo.mockReset();
  scrollTo.mockImplementation(function (this: HTMLElement, { top }) {
    scrolled.set(this, top);
  });
  HTMLElement.prototype.scrollTo = scrollTo as never;
  Object.defineProperty(HTMLElement.prototype, "scrollTop", {
    configurable: true,
    get(this: HTMLElement) {
      return scrolled.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      scrolled.set(this, value);
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => 1000,
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const index = [...document.querySelectorAll("[data-chapter]")].indexOf(
        this,
      );
      const top =
        index < 0
          ? 0
          : index * 1000 -
            (document.querySelector("[data-story]")
              ? (scrolled.get(document.querySelector("[data-story]")!) ?? 0)
              : 0);
      const height = index < 0 ? 0 : 1000;
      return {
        top,
        bottom: top + height,
        left: 0,
        right: 0,
        width: 0,
        height,
        x: 0,
        y: top,
        toJSON: () => ({}),
      };
    },
  );
}

const readTo = async (index: number) => {
  scrolled.set(story(), index * 1000);
  act(() => {
    story().dispatchEvent(new Event("scroll"));
  });
  await waitFor(() => expect(story().dataset.active).toBe(String(index)));
};
const chapterWith = (text: RegExp) =>
  [...document.querySelectorAll("[data-chapter]")].findIndex((node) =>
    text.test(node.textContent ?? ""),
  );
const dock = (name: string) =>
  within(screen.getByRole("navigation", { name: "Applications" })).getByRole(
    "button",
    { name },
  );

const openJourney = async () => {
  window.localStorage.setItem("observatory.mode", "explorer");
  window.localStorage.setItem(MODE_INTRO_KEYS.explorer, "1");
  act(() =>
    useObservatoryStore.setState({
      mode: "explorer",
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
  render(<ObservatoryShell />);
  const user = userEvent.setup();
  await user.click(dock("Journey"));
  return user;
};

beforeEach(mockLayout);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("the Journey keeps its place in the shell", () => {
  it("reopens on the chapter it was closed on", async () => {
    const user = await openJourney();
    await readTo(4);

    await user.click(screen.getByRole("button", { name: "Close Journey" }));
    expect(screen.queryByRole("region", { name: "Journey story" })).toBeNull();
    scrollTo.mockClear();

    await user.click(dock("Journey"));
    expect(story().dataset.active).toBe("4");
    expect(scrollTo).toHaveBeenCalledWith({ top: 4000, behavior: "auto" });
  });

  it("opens at the start when it was never moved", async () => {
    const user = await openJourney();
    await user.click(screen.getByRole("button", { name: "Close Journey" }));
    await user.click(dock("Journey"));

    expect(story().dataset.active).toBe("0");
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    ["halotask", "HaloTask Pro: The queue is a promise"],
    ["mystify", "Mystify Observatory: The visitor owns the Observatory state"],
    ["stocksphere", "StockSphere: Two shops, one stock transfer"],
  ])(
    "opens the %s investigation in Engineer and returns to the same Explorer chapter",
    async (projectId, title) => {
      const user = await openJourney();
      const chapter = chapterWith(new RegExp(title));
      expect(chapter).toBeGreaterThan(0);
      await readTo(chapter);

      await user.click(
        screen.getByRole("button", {
          name: `Inspect: ${title}`,
        }),
      );
      expect(useObservatoryStore.getState().mode).toBe("engineer");
      expect(
        document.querySelector(`[data-engine-room="${projectId}"]`),
      ).not.toBeNull();

      // Hidden while Engineer, then shown again on the same chapter.
      act(() => useObservatoryStore.getState().setMode("explorer"));
      await waitFor(() => expect(story().dataset.active).toBe(String(chapter)));
    },
  );

  it("offers evidence only for projects that have an investigation", async () => {
    await openJourney();
    const offered = screen
      .getAllByRole("button", { name: /^Inspect: / })
      .map((button) => button.textContent);

    expect(offered).toHaveLength(5);
    expect(offered.join(" ")).toMatch(/CyberShield/);
    expect(offered.join(" ")).toMatch(/HaloTask Pro/);
    expect(offered.join(" ")).toMatch(/AquaVeda/);
    expect(offered.join(" ")).toMatch(/Mystify/);
    expect(offered.join(" ")).toMatch(/StockSphere/);
    expect(offered.join(" ")).not.toMatch(/DevLens/);
  });

  it("comes back from a project to the chapter that sent the reader there", async () => {
    const user = await openJourney();
    const chapter = chapterWith(/Explore CyberShield/);
    await readTo(chapter);

    await user.click(
      screen.getByRole("button", { name: "Explore CyberShield" }),
    );
    expect(screen.getByRole("region", { name: "CyberShield" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /Back to Journey/ }));
    expect(story().dataset.active).toBe(String(chapter));
  });
});
