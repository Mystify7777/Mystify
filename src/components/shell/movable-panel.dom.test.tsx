// @vitest-environment jsdom
import React, { useRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DiagnosticsOverlay } from "@/components/shell/diagnostics";
import {
  MoveGrip,
  forgetPanelPositions,
  useMovablePanel,
} from "@/components/shell/movable-panel";

// jsdom has no layout, no PointerEvent and no pointer capture.
const VIEWPORT = { width: 1000, height: 700 };
// Where the panel sits with no offset: 100 wide, 50 tall, at (200, 60).
const BASE = { left: 200, top: 60, width: 100, height: 50 };

function Harness({ visible = true }: { visible?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { style, grip } = useMovablePanel("test", ref, visible);
  return (
    <div ref={ref} data-testid="panel" style={style}>
      <MoveGrip label="test" grip={grip} />
    </div>
  );
}

const offsetOf = (element: HTMLElement) => {
  const match = /translate\((-?\d+)px, (-?\d+)px\)/.exec(
    element.style.transform,
  );
  return match ? [Number(match[1]), Number(match[2])] : [0, 0];
};

const grip = () => screen.getByRole("button", { name: "Move the test panel" });
const pointer = (
  type: "pointerdown" | "pointermove",
  x: number,
  y: number,
  target: HTMLElement = grip(),
) =>
  fireEvent(
    target,
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      clientX: x,
      clientY: y,
      pointerId: 1,
    }),
  );
const drag = (from: [number, number], to: [number, number]) => {
  pointer("pointerdown", ...from);
  pointer("pointermove", ...to);
};

beforeEach(() => {
  forgetPanelPositions();
  Object.assign(window, {
    innerWidth: VIEWPORT.width,
    innerHeight: VIEWPORT.height,
  });
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.hasPointerCapture = () => true;
  // Layout position, which a transform does not change. The bounding box lags
  // behind a transform under reduced motion, so it is deliberately wrong here.
  const layout = {
    offsetLeft: BASE.left,
    offsetTop: BASE.top,
    offsetWidth: BASE.width,
    offsetHeight: BASE.height,
  };
  for (const [name, value] of Object.entries(layout)) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    right: 1,
    bottom: 1,
    width: 1,
    height: 1,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  for (const name of [
    "offsetLeft",
    "offsetTop",
    "offsetWidth",
    "offsetHeight",
  ]) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
  }
});

describe("movable panel", () => {
  it("starts where its CSS puts it", () => {
    render(<Harness />);
    expect(screen.getByTestId("panel").getAttribute("style")).toBeNull();
  });

  it("follows a drag by the grip", () => {
    render(<Harness />);
    drag([10, 10], [60, 90]);
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([50, 80]);
  });

  it("clamps against layout, not a bounding box that lags the transform", () => {
    render(<Harness />);
    pointer("pointerdown", 0, 0);
    act(() => {
      // Two moves before any render, over a bounding box that is stale.
      pointer("pointermove", 300, 0);
      pointer("pointermove", -5000, 0);
    });
    // Left edge at 8px: 200 + x = 8.
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([-192, 0]);
  });

  it("keeps the panel on screen and clear of the status bar", () => {
    render(<Harness />);
    drag([0, 0], [-5000, -5000]);
    // left edge at 8px, top edge at 40px
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([-192, -20]);
    drag([0, 0], [5000, 5000]);
    // right edge at 992px, bottom edge at 692px
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([692, 582]);
  });

  it("moves with the arrow keys, in bigger steps with Shift, and Home resets", () => {
    render(<Harness />);
    fireEvent.keyDown(grip(), { key: "ArrowRight" });
    fireEvent.keyDown(grip(), { key: "ArrowDown", shiftKey: true });
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([16, 64]);

    fireEvent.keyDown(grip(), { key: "Home" });
    expect(screen.getByTestId("panel").style.transform).toBe("");
  });

  it("resets on a double click", () => {
    render(<Harness />);
    fireEvent.keyDown(grip(), { key: "ArrowRight" });
    fireEvent.doubleClick(grip());
    expect(screen.getByTestId("panel").style.transform).toBe("");
  });

  it("leaves other keys alone", () => {
    render(<Harness />);
    const notPrevented = fireEvent.keyDown(grip(), { key: "Enter" });
    expect(notPrevented).toBe(true);
    expect(screen.getByTestId("panel").getAttribute("style")).toBeNull();
  });

  it("comes back where it was left after being toggled off and on", () => {
    const first = render(<Harness />);
    drag([0, 0], [40, 30]);
    first.unmount();

    render(<Harness />);
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([40, 30]);
  });

  it("is pulled back in when the window shrinks", () => {
    render(<Harness />);
    drag([0, 0], [600, 0]);
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([600, 0]);

    act(() => {
      Object.assign(window, { innerWidth: 500 });
      window.dispatchEvent(new Event("resize"));
    });
    // right edge at 492px
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([192, 0]);
  });

  it("is pulled back in if the window shrank while it was away", () => {
    const view = render(<Harness />);
    drag([0, 0], [600, 0]);
    view.rerender(<Harness visible={false} />);

    Object.assign(window, { innerWidth: 500 });
    view.rerender(<Harness visible />);
    expect(offsetOf(screen.getByTestId("panel"))).toEqual([192, 0]);
  });
});

describe("the diagnostics overlay", () => {
  it("can be moved, and keeps its label", () => {
    render(<DiagnosticsOverlay />);
    const overlay = screen.getByRole("region", { name: "Diagnostics overlay" });
    fireEvent.keyDown(
      screen.getByRole("button", { name: "Move the diagnostics panel" }),
      { key: "ArrowRight" },
    );
    expect(offsetOf(overlay)).toEqual([16, 0]);
  });
});
