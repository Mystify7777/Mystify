// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startChromeReveal } from "@/components/shell/chrome-reveal";
import {
  HIDE_DELAY_MS,
  REVEAL_DELAY_MS,
} from "@/components/shell/chrome-visibility";

const root = document.documentElement;
const attr = (edge: "top" | "bottom") =>
  root.dataset[edge === "top" ? "chromeTop" : "chromeBottom"];

const HEIGHT = 800;
let stop: () => void;

/** A zone whose real box is where it would sit on screen when revealed. */
function zone(edge: "top" | "bottom", box: { top: number; bottom: number }) {
  const el = document.createElement("div");
  el.setAttribute("data-chrome-zone", edge);
  const button = document.createElement("button");
  el.append(button);
  el.getBoundingClientRect = () =>
    ({ ...box, left: 0, right: 100, width: 100, height: 40 }) as DOMRect;
  document.body.append(el);
  return { el, button };
}

const moveTo = (y: number, buttons = 0) =>
  window.dispatchEvent(
    new MouseEvent("pointermove", { clientY: y, buttons, bubbles: true }),
  );
const settle = (ms: number) => vi.advanceTimersByTime(ms);

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    value: HEIGHT,
  });
  zone("top", { top: 0, bottom: 32 });
  zone("bottom", { top: 720, bottom: 760 });
  stop = startChromeReveal();
  settle(HIDE_DELAY_MS); // the start-up grace, so each test begins hidden
});
afterEach(() => {
  stop();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("startChromeReveal", () => {
  it("takes over <html> while running and puts it back after", () => {
    expect(root.dataset.chrome).toBe("auto");
    expect(attr("top")).toBe("hidden");
    expect(attr("bottom")).toBe("hidden");

    stop();

    expect(root.dataset.chrome).toBeUndefined();
    expect(attr("top")).toBeUndefined();
    expect(attr("bottom")).toBeUndefined();
    stop = startChromeReveal();
  });

  it("lets the chrome settle away rather than snatching it at once", () => {
    stop();
    stop = startChromeReveal();
    expect(attr("bottom")).toBe("shown");

    settle(HIDE_DELAY_MS);

    expect(attr("bottom")).toBe("hidden");
  });

  it("brings the top back only after the pointer rests at the edge", () => {
    moveTo(2);
    settle(REVEAL_DELAY_MS - 1);
    expect(attr("top")).toBe("hidden");

    settle(1);
    expect(attr("top")).toBe("shown");
    expect(attr("bottom")).toBe("hidden");
  });

  it("does not bring it back for a pointer that only brushes the edge", () => {
    moveTo(2);
    settle(REVEAL_DELAY_MS - 50);
    moveTo(300);
    settle(REVEAL_DELAY_MS * 2);

    expect(attr("top")).toBe("hidden");
  });

  it("brings the bottom back the same way", () => {
    moveTo(HEIGHT - 2);
    settle(REVEAL_DELAY_MS);

    expect(attr("bottom")).toBe("shown");
    expect(attr("top")).toBe("hidden");
  });

  it("holds while the pointer is over the chrome or just past it", () => {
    moveTo(2);
    settle(REVEAL_DELAY_MS);
    moveTo(30); // on the bar
    settle(HIDE_DELAY_MS * 2);
    expect(attr("top")).toBe("shown");

    moveTo(32 + 10); // drifting just below it
    settle(HIDE_DELAY_MS * 2);
    expect(attr("top")).toBe("shown");
  });

  it("ignores a zone element that is not displayed, such as the strip on a short screen", () => {
    // display:none reports an empty box at 0,0, which must not hold the zone.
    const strip = document.createElement("footer");
    strip.setAttribute("data-chrome-zone", "bottom");
    strip.getBoundingClientRect = () =>
      ({
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        width: 0,
        height: 0,
      }) as DOMRect;
    document.body.append(strip);

    moveTo(HEIGHT - 2);
    settle(REVEAL_DELAY_MS);
    expect(attr("bottom")).toBe("shown");

    moveTo(300);
    settle(HIDE_DELAY_MS);

    expect(attr("bottom")).toBe("hidden");
  });

  it("goes again a moment after the pointer leaves it", () => {
    moveTo(2);
    settle(REVEAL_DELAY_MS);
    moveTo(400);
    settle(HIDE_DELAY_MS - 1);
    expect(attr("top")).toBe("shown");

    settle(1);
    expect(attr("top")).toBe("hidden");
  });

  it("stays away while a button is held, so dragging to an edge is safe", () => {
    moveTo(HEIGHT - 1, 1);
    settle(REVEAL_DELAY_MS * 3);

    expect(attr("bottom")).toBe("hidden");
  });

  it("hides when the pointer leaves the page", () => {
    moveTo(2);
    settle(REVEAL_DELAY_MS);
    root.dispatchEvent(new MouseEvent("mouseleave"));
    settle(HIDE_DELAY_MS);

    expect(attr("top")).toBe("hidden");
  });

  it("comes back at once for keyboard focus, and goes when focus leaves", () => {
    const bar = document.querySelector<HTMLElement>(
      '[data-chrome-zone="top"] button',
    )!;
    const matches = vi
      .spyOn(Element.prototype, "matches")
      .mockImplementation(function (this: Element, selector: string) {
        return selector === ":focus-visible" ? true : false;
      });

    bar.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(attr("top")).toBe("shown");

    bar.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: null }),
    );
    settle(HIDE_DELAY_MS);
    expect(attr("top")).toBe("hidden");
    matches.mockRestore();
  });

  it("ignores the focus a mouse click leaves behind", () => {
    const bar = document.querySelector<HTMLElement>(
      '[data-chrome-zone="top"] button',
    )!;
    // jsdom reports no :focus-visible, which is what a click leaves.
    bar.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));

    expect(attr("top")).toBe("hidden");
  });

  it("stops listening when stopped", () => {
    stop();
    moveTo(2);
    settle(REVEAL_DELAY_MS * 2);

    expect(attr("top")).toBeUndefined();
    stop = startChromeReveal();
  });
});
