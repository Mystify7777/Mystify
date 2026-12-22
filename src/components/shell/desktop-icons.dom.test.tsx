// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DesktopIcons, type DesktopIcon } from "./desktop-icons";

const icon = (over: Partial<DesktopIcon> = {}): DesktopIcon => ({
  id: "aquaveda",
  title: "AquaVeda",
  href: "https://example.test/",
  onOpen: () => {},
  iconUrl: "https://example.test/favicon.ico",
  ...over,
});

function mount(icons: DesktopIcon[]) {
  return render(
    <DesktopIcons
      label="Projects"
      hint="Open a project"
      accent="engineer"
      icons={icons}
    />,
  );
}

const picture = (root: HTMLElement) => root.querySelector("img");
const letter = (root: HTMLElement) =>
  root.querySelector("a span[aria-hidden] > span");
const hidden = (element: Element | null) =>
  element?.className.includes("opacity-0") ?? false;

afterEach(cleanup);

describe("DesktopIcons tile", () => {
  it("shows the first letter at once while the icon is still loading", () => {
    const { container } = mount([icon()]);
    expect(letter(container)?.textContent).toBe("A");
    expect(hidden(letter(container))).toBe(false);
    // The image is in place but invisible, so it takes no space and shows nothing.
    expect(picture(container)).not.toBeNull();
    expect(hidden(picture(container))).toBe(true);
  });

  it("swaps to the icon once it has loaded", () => {
    const { container } = mount([icon()]);
    fireEvent.load(picture(container)!);
    expect(hidden(picture(container))).toBe(false);
    expect(hidden(letter(container))).toBe(true);
  });

  it("keeps the letter, and drops the image, when the icon fails", () => {
    const { container } = mount([icon()]);
    fireEvent.error(picture(container)!);
    expect(picture(container)).toBeNull();
    expect(letter(container)?.textContent).toBe("A");
    expect(hidden(letter(container))).toBe(false);
  });

  it("shows the letter only when there is no icon URL", () => {
    const { container } = mount([icon({ iconUrl: undefined })]);
    expect(picture(container)).toBeNull();
    expect(letter(container)?.textContent).toBe("A");
  });

  it("starts again from the letter when the icon URL changes", () => {
    const view = mount([icon()]);
    fireEvent.load(picture(view.container)!);
    expect(hidden(picture(view.container))).toBe(false);

    view.rerender(
      <DesktopIcons
        label="Projects"
        hint="Open a project"
        accent="engineer"
        icons={[icon({ iconUrl: "https://example.test/new.png" })]}
      />,
    );
    expect(picture(view.container)?.getAttribute("src")).toBe(
      "https://example.test/new.png",
    );
    expect(hidden(picture(view.container))).toBe(true);
    expect(hidden(letter(view.container))).toBe(false);
  });

  it("a failure of the old URL does not block a new one", () => {
    const view = mount([icon()]);
    fireEvent.error(picture(view.container)!);
    view.rerender(
      <DesktopIcons
        label="Projects"
        hint="Open a project"
        accent="engineer"
        icons={[icon({ iconUrl: "https://example.test/new.png" })]}
      />,
    );
    expect(picture(view.container)).not.toBeNull();
    fireEvent.load(picture(view.container)!);
    expect(hidden(picture(view.container))).toBe(false);
  });

  it("uses an icon the browser already has without waiting for a load event", () => {
    const complete = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "complete",
    );
    const width = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "naturalWidth",
    );
    Object.defineProperty(HTMLImageElement.prototype, "complete", {
      configurable: true,
      get: () => true,
    });
    Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
      configurable: true,
      get: () => 32,
    });
    try {
      const { container } = mount([icon()]);
      expect(hidden(picture(container))).toBe(false);
      expect(hidden(letter(container))).toBe(true);
    } finally {
      if (complete)
        Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
      else
        delete (HTMLImageElement.prototype as { complete?: boolean }).complete;
      if (width)
        Object.defineProperty(
          HTMLImageElement.prototype,
          "naturalWidth",
          width,
        );
      else
        delete (HTMLImageElement.prototype as { naturalWidth?: number })
          .naturalWidth;
    }
  });
});
