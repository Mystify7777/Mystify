// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MODE_ORDER } from "@/components/modes/mode-gateway";
import { appRegistry } from "@/components/shell/apps/app-registry";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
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
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      notifications: [],
      activeWindowId: null,
      nextZIndex: 1,
    }),
  );

beforeEach(() => reset(null));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
});

const dock = () =>
  within(screen.getByRole("navigation", { name: "Applications" }));
const credentialsWindow = () =>
  screen.queryByRole("region", { name: "Credentials" });

describe("registry", () => {
  it("registers the Credentials app under the reserved certifications id", () => {
    const app = appRegistry.get("certifications");
    expect(app?.title).toBe("Credentials");
  });
});

describe.each(MODE_ORDER)("Credentials reachability in %s mode", (mode) => {
  const renderShell = () => {
    window.localStorage.setItem("observatory.mode", mode);
    reset(mode);
    render(<ObservatoryShell />);
    return userEvent.setup();
  };

  // In Explorer, Credentials lives in the Index's Extensions, not the dock.
  it("opens from the mode launcher at that mode's depth, once", async () => {
    const user = renderShell();
    expect(credentialsWindow()).toBeNull();

    if (mode === "explorer") {
      await user.click(await dock().findByRole("button", { name: "Index" }));
      const extensions = await screen.findByRole("region", {
        name: "Extensions",
      });
      await user.click(
        within(extensions).getByRole("button", { name: "Credentials" }),
      );
    } else {
      await user.click(
        await dock().findByRole("button", { name: "Credentials" }),
      );
    }

    const win = credentialsWindow()!;
    expect(
      win
        .querySelector("[data-app='certifications']")
        ?.getAttribute("data-mode"),
    ).toBe(mode);
    expect(within(win).getByText(/Smart India Hackathon 2024/)).toBeTruthy();
    expect(dock().getAllByRole("button", { name: "Credentials" })).toHaveLength(
      1,
    );
  });

  it("opens from the registered command", async () => {
    renderShell();
    await dock().findByRole("button", { name: "Projects" });

    const command = useObservatoryStore
      .getState()
      .commands.find((item) => item.id === "certifications.open");
    expect(command?.label).toBe("Open Credentials");
    expect(command?.description).toMatch(/competition/i);

    act(() => command!.execute());
    expect(credentialsWindow()).not.toBeNull();
  });
});

describe("window budget", () => {
  it("explains a refused launch instead of failing silently (Recruiter allows two windows)", async () => {
    window.localStorage.setItem("observatory.mode", "recruiter");
    reset("recruiter");
    render(<ObservatoryShell />);
    const user = userEvent.setup();
    await user.click(await dock().findByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));

    await user.click(dock().getByRole("button", { name: "Credentials" }));

    expect(credentialsWindow()).toBeNull();
    const limit = within(
      screen.getByRole("dialog", { name: "Window limit reached" }),
    );
    expect(limit.getByText(/Close one to open Credentials/)).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Window limit reached" }),
    ).toBeNull();
  });
});
