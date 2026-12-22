/** @vitest-environment jsdom */
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PassiveLogPanel } from "@/components/shell/passive-log-panel";

const opener = { current: null };

function mount(options: { narrow: boolean; dockTop?: number }) {
  vi.stubGlobal("innerHeight", 568);
  window.matchMedia = ((query: string) => ({
    matches: options.narrow,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
  if (options.dockTop !== undefined) {
    const dock = document.createElement("div");
    dock.setAttribute("data-dock", "");
    dock.getBoundingClientRect = () => ({ top: options.dockTop }) as DOMRect;
    document.body.append(dock);
  }
  render(<PassiveLogPanel opener={opener} onClose={() => undefined} />);
  return screen.getByRole("dialog", { name: "System log, read-only" });
}

afterEach(() => {
  cleanup();
  document.querySelectorAll("[data-dock]").forEach((el) => el.remove());
  vi.unstubAllGlobals();
});

describe("system log and the dock", () => {
  it("sits on the status strip on wide screens, whatever the dock does", () => {
    const panel = mount({ narrow: false, dockTop: 450 });

    expect(panel.style.bottom).toBe("36px");
    expect(panel.hasAttribute("data-clears-dock")).toBe(false);
  });

  it("is lifted above the dock on a narrow screen", () => {
    // Dock top at 450 of 568: the panel's bottom edge clears it with a gap.
    const panel = mount({ narrow: true, dockTop: 450 });

    expect(panel.style.bottom).toBe("122px");
    expect(panel.hasAttribute("data-clears-dock")).toBe(true);
    // Never taller than the space between the top bar and the dock.
    expect(panel.style.maxHeight).toContain("100dvh - 178px");
  });

  it("stays on the status strip when the dock is not on screen", () => {
    const panel = mount({ narrow: true });

    expect(panel.style.bottom).toBe("36px");
  });

  it("never sits lower than the status strip", () => {
    const panel = mount({ narrow: true, dockTop: 566 });

    expect(panel.style.bottom).toBe("36px");
  });
});
