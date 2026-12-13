// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STACK_BELOW } from "@/features/explorer/use-element-width";
import { ExplorerExperience } from "@/features/explorer";

/**
 * jsdom has no layout, so the window's width is supplied by hand. Explorer
 * lives in a resizable window, so its layout must follow that window's width
 * and never the viewport's (a 1280px viewport can hold a 400px window).
 */
let width = 0;
const observers = new Set<() => void>();

beforeEach(() => {
  width = 0;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  globalThis.ResizeObserver = class {
    private notify: () => void;
    constructor(callback: ResizeObserverCallback) {
      this.notify = () => callback([], this as unknown as ResizeObserver);
    }
    observe() {
      observers.add(this.notify);
    }
    unobserve() {}
    disconnect() {
      observers.delete(this.notify);
    }
  } as unknown as typeof ResizeObserver;
});
afterEach(() => {
  cleanup();
  observers.clear();
  // @ts-expect-error restore jsdom's default
  delete HTMLElement.prototype.clientWidth;
});

function resizeTo(next: number) {
  width = next;
  act(() => observers.forEach((notify) => notify()));
}

const filterToggle = () =>
  screen.queryByRole("button", { name: /Search and filters/ });
const searchField = () => screen.queryByRole("searchbox");

describe("layout follows the window's width", () => {
  it("shows the filters beside the results in a wide window", () => {
    width = 1000;
    render(<ExplorerExperience />);
    expect(filterToggle()).toBeNull();
    expect(searchField()).not.toBeNull();
  });

  it("stacks, with filters behind a toggle, once the window is narrow", () => {
    width = 1000;
    render(<ExplorerExperience />);
    resizeTo(STACK_BELOW - 1);

    expect(filterToggle()).not.toBeNull();
    expect(searchField()).toBeNull(); // hidden, so out of the accessibility tree
  });

  it("switches exactly at the threshold, in both directions", () => {
    width = STACK_BELOW;
    render(<ExplorerExperience />);
    expect(filterToggle()).toBeNull();

    resizeTo(STACK_BELOW - 1);
    expect(filterToggle()).not.toBeNull();
    resizeTo(STACK_BELOW);
    expect(filterToggle()).toBeNull();
  });

  it("reveals and hides the filters from the toggle when stacked", async () => {
    width = 400;
    render(<ExplorerExperience />);
    const toggle = filterToggle()!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(searchField()).not.toBeNull();

    await userEvent.click(toggle);
    expect(searchField()).toBeNull();
  });

  it("keeps what was typed when the filters are hidden and shown again", async () => {
    width = 400;
    render(<ExplorerExperience />);
    await userEvent.click(filterToggle()!);
    await userEvent.type(searchField()!, "halo");
    await userEvent.click(filterToggle()!); // hide

    resizeTo(1000); // widen: filters are beside the results again
    expect((searchField() as HTMLInputElement).value).toBe("halo");
  });

  it("flags active filters on the toggle while they are tucked away", async () => {
    width = 400;
    render(<ExplorerExperience />);
    await userEvent.click(filterToggle()!);
    await userEvent.type(searchField()!, "halo");
    await userEvent.click(filterToggle()!); // hide again
    expect(filterToggle()!.textContent).toContain("(active)");
  });

  it("treats an unmeasurable window as wide, so nothing is hidden by mistake", () => {
    width = 0; // what jsdom, or a window not yet laid out, reports
    render(<ExplorerExperience />);
    expect(filterToggle()).toBeNull();
    expect(searchField()).not.toBeNull();
  });

  it("lays cards out to fit the space they have, never a fixed column count", () => {
    width = 400;
    render(<ExplorerExperience />);
    const list = document.querySelector("[data-explorer-card]")!.closest("ul")!;
    expect(list.className).toContain("auto-fill");
    expect(list.className).not.toMatch(/(^|\s)(sm|lg|md):grid-cols/);
  });
});

describe("a compact header inside the window", () => {
  it("adds no padding of its own, since the window body already pads", () => {
    width = 1000;
    render(<ExplorerExperience />);
    const root = document.querySelector("[data-explorer]")!;
    expect(root.className).not.toMatch(/(^|\s)(sm:)?p-\d/);
  });

  it("keeps one heading and the one-line description, without repeating the mode", () => {
    width = 1000;
    render(<ExplorerExperience />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Projects" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/Filter by type, status or technology/),
    ).toBeTruthy();
    // The mode pill and the window title already say "Explorer".
    expect(
      document.querySelector("[data-explorer] header")!.textContent,
    ).not.toContain("Explorer");
  });
});
