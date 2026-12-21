// @vitest-environment jsdom
import React, { useRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useFillHeight } from "@/features/projects/use-fill-height";

let observed: (() => void) | undefined;

beforeEach(() => {
  observed = undefined;
  window.ResizeObserver = class {
    constructor(callback: () => void) {
      observed = callback;
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

function screenIs(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: desktop,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
}

// jsdom has no layout, so the content area is given a size.
const area = { clientHeight: 600, padding: 16, row: 40 };

function Probe({ enabled = true }: { enabled?: boolean }) {
  const region = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const height = useFillHeight(region, row, { min: 320, enabled });
  return (
    <div
      data-testid="area"
      style={{
        paddingTop: area.padding,
        paddingBottom: area.padding,
      }}
      ref={(el) => {
        if (el)
          Object.defineProperty(el, "clientHeight", {
            configurable: true,
            get: () => area.clientHeight,
          });
      }}
    >
      <div ref={region}>
        <div
          ref={(el) => {
            (row as { current: HTMLDivElement | null }).current = el;
            if (el)
              Object.defineProperty(el, "offsetHeight", {
                configurable: true,
                value: area.row,
              });
          }}
        />
        <output>{height === null ? "none" : height}</output>
      </div>
    </div>
  );
}

describe("useFillHeight", () => {
  it("fills what the window's content area has left", () => {
    screenIs(true);
    area.clientHeight = 600;
    render(<Probe />);
    // 600 - 32 padding - 12 gap - 40 row
    expect(screen.getByRole("status").textContent).toBe("516");
  });

  it("follows the window as it is resized", () => {
    screenIs(true);
    area.clientHeight = 600;
    render(<Probe />);

    area.clientHeight = 900;
    act(() => observed?.());

    expect(screen.getByRole("status").textContent).toBe("816");
  });

  it("never goes below the minimum", () => {
    screenIs(true);
    area.clientHeight = 300;
    render(<Probe />);
    expect(screen.getByRole("status").textContent).toBe("320");
  });

  it("keeps the last size while the window is hidden and measures nothing", () => {
    screenIs(true);
    area.clientHeight = 600;
    render(<Probe />);

    area.clientHeight = 0;
    act(() => observed?.());

    expect(screen.getByRole("status").textContent).toBe("516");
  });

  it("leaves the caller's default where the window has no height of its own", () => {
    screenIs(false);
    area.clientHeight = 600;
    render(<Probe />);
    expect(screen.getByRole("status").textContent).toBe("none");
  });

  it("leaves the default when not asked to fill", () => {
    screenIs(true);
    render(<Probe enabled={false} />);
    expect(screen.getByRole("status").textContent).toBe("none");
  });
});
