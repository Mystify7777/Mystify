// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VisitorTools } from "./visitor-tools";
import {
  CONSENT_KEY,
  createClock,
  locationFor,
  readConsent,
  initializeMeasurement,
  preserveLegacyPreference,
  startMeasurement,
  writeConsent,
} from "./measurement";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("stops at idle, resumes on input and excludes background time", () => {
  const clock = createClock(0, true);
  expect(clock.take(30000)).toBe(30000);
  expect(clock.take(60000)).toBe(30000);
  expect(clock.take(90000)).toBe(0);
  clock.input(91000);
  expect(clock.take(91500)).toBe(500);
  clock.focus(91500, false);
  expect(clock.take(100000)).toBe(0);
  clock.focus(100000, true);
  expect(clock.take(101000)).toBe(1000);
});

it("only counts the foreground surface and labels project windows", () => {
  const win = {
    id: "projects",
    appId: "projects",
    title: "Projects",
    isOpen: true,
    isMinimized: false,
    zIndex: 1,
  };
  expect(
    locationFor("explorer", { ...win, id: "assistant" }, "cybershield", false),
  ).toEqual({ mode: "explorer", surface: "assistant", projectId: null });
  expect(locationFor("recruiter", win, "cybershield", false).surface).toBe(
    "project-detail",
  );
  expect(locationFor("recruiter", win, "cybershield", true).surface).toBe(
    "palette",
  );
  expect(
    locationFor("explorer", { ...win, id: "live:cybershield" }, null, false)
      .projectId,
  ).toBe("cybershield");
  expect(
    locationFor("explorer", { ...win, isMinimized: true }, null, false).surface,
  ).toBe("desktop");
  expect(
    locationFor("engineer", { ...win, isSuspended: true }, null, false).surface,
  ).toBe("desktop");
});

it("flushes the old mode once, pauses on blur and respects reset before the next flush", () => {
  vi.useFakeTimers();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  const send = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", send);
  writeConsent(true);
  const timer = startMeasurement(
    readConsent()!,
    locationFor("recruiter", undefined, null, false),
  );
  vi.advanceTimersByTime(3500);
  timer.move(locationFor("engineer", undefined, null, false));
  vi.advanceTimersByTime(1000);
  window.dispatchEvent(new Event("blur"));
  vi.advanceTimersByTime(20000);
  window.dispatchEvent(new Event("focus"));
  vi.advanceTimersByTime(1000);
  localStorage.removeItem(CONSENT_KEY);
  timer.stop();
  expect(
    send.mock.calls.map(([, init]) => JSON.parse(init.body)),
  ).toMatchObject([
    { mode: "recruiter", activeMs: 3500 },
    { mode: "engineer", activeMs: 1000 },
  ]);
});

it("defaults on, rotates expired IDs and preserves an opt-out across visits", () => {
  const id = initializeMeasurement();
  expect(id).toBeTruthy();
  expect(initializeMeasurement()).toBe(id);
  localStorage.setItem(CONSENT_KEY, JSON.stringify({ id, expires: 1 }));
  expect(initializeMeasurement()).not.toBe(id);
  writeConsent(false);
  expect(initializeMeasurement()).toBeNull();
  expect(localStorage.getItem(CONSENT_KEY)).toBe("off");
});

it("leaves returning browsers without a previous ID off", () => {
  localStorage.setItem("observatory.mode", "engineer");
  preserveLegacyPreference();
  expect(initializeMeasurement()).toBeNull();
});

it.each([{ doNotTrack: "1" }, { globalPrivacyControl: true }])(
  "honors browser privacy signals %o",
  (signal) => {
    vi.stubGlobal("navigator", signal);
    expect(initializeMeasurement()).toBeNull();
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
  },
);

it("supports feedback without tracking and preserves a failed draft for idempotent retry", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal("fetch", send);
  render(
    <VisitorTools
      mode="engineer"
      palette={false}
      project={null}
      paused={false}
      buttonClass=""
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Feedback & privacy" }));
  expect(readConsent()).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox"));
  expect(readConsent()).toBeNull();
  fireEvent.change(screen.getByLabelText("Your feedback"), {
    target: { value: "Test" },
  });
  const button = screen.getByRole("button", { name: "Send feedback" });
  fireEvent.click(button);
  await screen.findByText(/Couldn’t confirm/);
  fireEvent.click(button);
  await screen.findByText(/Thank you/);
  expect(send.mock.calls[1][1].body).toBe(send.mock.calls[0][1].body);
  expect(send.mock.calls[0][1].body).not.toContain("visitorId");
  expect(readConsent()).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  await waitFor(() => expect(readConsent()).toBeTruthy());
  act(() => {
    window.localStorage.clear();
    window.dispatchEvent(new Event("storage"));
  });
  expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
    false,
  );
});
