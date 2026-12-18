// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useChaos } from "@/components/shell/chaos";
import { forgetPanelPositions } from "@/components/shell/movable-panel";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useSessionLog } from "@/components/shell/session-log";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));
vi.mock("@/features/mode-boot", () => ({
  ModeBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const reset = (mode: ObservatoryMode | null) =>
  act(() => {
    useChaos.setState({ off: [], panelOpen: false });
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    });
  });

const renderShell = (mode: ObservatoryMode) => {
  window.localStorage.setItem("observatory.mode", mode);
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
};

afterEach(() => {
  forgetPanelPositions();
  cleanup();
  window.localStorage.clear();
  reset(null);
});

const dock = () => screen.queryByRole("navigation", { name: "Applications" });
const strip = () =>
  screen.queryByRole("contentinfo", { name: "Session status" });
const panel = () => screen.queryByRole("dialog", { name: "Chaos Controls" });

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.keyboard("/");
  await user.type(
    screen.getByRole("combobox", { name: "Search actions" }),
    "chaos{Enter}",
  );
  return within(panel()!);
}

describe("chaos controls", () => {
  it("is offered only in Engineer", async () => {
    const user = renderShell("explorer");

    await user.keyboard("/");

    expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
    expect(screen.queryByRole("option", { name: /Chaos Controls/ })).toBeNull();
  });

  it("switches the dock off and on, and says the system is stressed", async () => {
    const user = renderShell("engineer");
    const controls = await openPanel(user);
    expect(dock()).not.toBeNull();

    await user.click(controls.getByRole("switch", { name: /Dock/ }));

    expect(dock()).toBeNull();
    expect(screen.getByText("⚠ System under stress.")).toBeTruthy();
    expect(controls.getByText("1 of 9 off.")).toBeTruthy();

    await user.click(controls.getByRole("button", { name: "Restore all" }));

    expect(dock()).not.toBeNull();
    expect(screen.queryByText("⚠ System under stress.")).toBeNull();
  });

  it("hides windows without closing them", async () => {
    const user = renderShell("engineer");
    act(() =>
      useObservatoryStore
        .getState()
        .openWindow({ id: "lab", title: "Lab", appId: "lab" }),
    );
    expect(screen.getByRole("region", { name: "Lab" })).toBeTruthy();
    const controls = await openPanel(user);

    await user.click(controls.getByRole("switch", { name: /Windows/ }));
    expect(screen.queryByRole("region", { name: "Lab" })).toBeNull();
    expect(useObservatoryStore.getState().windows).toHaveLength(1);

    await user.click(controls.getByRole("switch", { name: /Windows/ }));
    expect(screen.getByRole("region", { name: "Lab" })).toBeTruthy();
  });

  it("removes the palette, and the panel still closes with Escape", async () => {
    const user = renderShell("engineer");
    const controls = await openPanel(user);

    await user.click(controls.getByRole("switch", { name: /Command palette/ }));
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.queryByRole("combobox")).toBeNull();

    await user.keyboard("{Escape}");
    expect(panel()).toBeNull();
  });

  it("keeps logging while the strip is off, and records each switch", async () => {
    const user = renderShell("engineer");
    const controls = await openPanel(user);

    await user.click(controls.getByRole("switch", { name: /Log strip/ }));
    expect(strip()).toBeNull();
    act(() =>
      useObservatoryStore
        .getState()
        .openWindow({ id: "lab", title: "Lab", appId: "lab" }),
    );

    const texts = useSessionLog.getState().entries.map((entry) => entry.text);
    expect(texts).toContain("Log strip switched off.");
    expect(texts).toContain("Lab opened.");
  });

  it("puts everything back when leaving Engineer", async () => {
    const user = renderShell("engineer");
    const controls = await openPanel(user);
    await user.click(controls.getByRole("switch", { name: /Dock/ }));
    expect(dock()).toBeNull();

    act(() => useObservatoryStore.getState().setMode("explorer"));

    expect(useChaos.getState().off).toEqual([]);
    expect(panel()).toBeNull();
    expect(dock()).not.toBeNull();
  });
});

describe("moving the chaos panel", () => {
  const moved = () => {
    const match = /translate\((-?\d+)px, (-?\d+)px\)/.exec(
      panel()!.style.transform,
    );
    return match ? [Number(match[1]), Number(match[2])] : [0, 0];
  };

  it("moves by its grip, keeps its switches working, and is where it was left on reopening", async () => {
    // Layout position: a transform does not change it.
    const layout = {
      offsetLeft: 600,
      offsetTop: 40,
      offsetWidth: 330,
      offsetHeight: 360,
    };
    for (const [name, value] of Object.entries(layout)) {
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get: () => value,
      });
    }
    const user = renderShell("engineer");
    const controls = await openPanel(user);

    fireEvent.keyDown(
      controls.getByRole("button", { name: "Move the chaos panel" }),
      { key: "ArrowLeft", shiftKey: true },
    );
    expect(moved()).toEqual([-64, 0]);

    await user.click(controls.getByRole("switch", { name: /Dock/ }));
    expect(dock()).toBeNull();
    await user.click(controls.getByRole("button", { name: "Restore all" }));

    await user.click(
      controls.getByRole("button", { name: "Close chaos controls" }),
    );
    expect(panel()).toBeNull();
    await openPanel(user);
    expect(moved()).toEqual([-64, 0]);
    for (const name of Object.keys(layout)) {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
        name
      ];
    }
  });
});
