// @vitest-environment jsdom
import { afterEach, vi, it, expect } from "vitest";
import { cleanup, render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useObservatoryStore } from "@/state/use-observatory-store";
import React from "react";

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

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useObservatoryStore.getState().resetVisitorState();
});

function start(mode: "explorer" | "engineer" | "recruiter", enabled = true) {
  vi.stubEnv("NEXT_PUBLIC_SUMMARY_ENABLED", String(enabled));
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ summary: null }) }),
  );
  localStorage.setItem("observatory.mode", mode);
  act(() => useObservatoryStore.setState({ mode }));
  render(<ObservatoryShell />);
  return userEvent.setup();
}

it("keeps the command out of Recruiter", () => {
  start("recruiter");
  expect(
    useObservatoryStore
      .getState()
      .commands.some((c) => c.id === "shell.visitor-insights"),
  ).toBe(false);
});
it("opens the small-cohort state from the Explorer palette and closes with Escape", async () => {
  const user = start("explorer");
  await user.click(screen.getByRole("button", { name: "Commands" }));
  await user.type(
    screen.getByRole("combobox", { name: "Search actions" }),
    "visitor insights{Enter}",
  );
  expect(await screen.findByText("Waiting for more visits")).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith(
    "/api/insights/summary",
    expect.objectContaining({ credentials: "omit" }),
  );
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Visitor insights" })).toBeNull();
});
it("shows only the summary from the Engineer terminal", async () => {
  const user = start("engineer");
  vi.mocked(fetch).mockResolvedValue(
    new Response(
      JSON.stringify({
        summary: { visits: 40, seconds: 90, leadingMode: "explorer" },
      }),
    ),
  );
  await user.click(screen.getByRole("button", { name: "Terminal" }));
  await user.type(
    screen.getByRole("textbox", { name: "Terminal input" }),
    "insights{Enter}",
  );
  expect(await screen.findByText("≈ 40")).toBeTruthy();
  expect(screen.getByText("≈ 1m 30s")).toBeTruthy();
});

it("omits the command in a disabled build", () => {
  start("explorer", false);
  expect(
    useObservatoryStore
      .getState()
      .commands.some((c) => c.id === "shell.visitor-insights"),
  ).toBe(false);
});

it("retries a failed report separately from a small cohort", async () => {
  const user = start("engineer");
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 503 }));
  await user.keyboard("{Control>}k{/Control}");
  await user.type(
    screen.getByRole("combobox", { name: "Search actions" }),
    "visitor insights{Enter}",
  );
  await user.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Waiting for more visits")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(2);
});
