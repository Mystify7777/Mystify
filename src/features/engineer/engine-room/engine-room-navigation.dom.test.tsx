// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EngineRoom } from ".";

afterEach(cleanup);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const selected = () =>
  (screen.getByRole("combobox") as HTMLSelectElement).value;
const versions = () =>
  within(screen.getByRole("navigation", { name: "Versions" }));

describe("Engine Room navigation", () => {
  it("keeps the ladder at five rungs", () => {
    render(<EngineRoom />);
    press("By project");
    const ladder = within(
      screen.getByRole("navigation", { name: "Inspection ladder" }),
    );
    expect(ladder.getAllByRole("button")).toHaveLength(5);
  });

  it("says so when the requested project is not in the registry", () => {
    render(<EngineRoom initialProjectId="nope" />);
    expect(screen.getByRole("status").textContent).toMatch(
      /No project with the id .nope. is in the registry/,
    );
    press("1. Structure"); // still usable
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "devlens" },
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("switches AquaVeda versions without leaving the rung, then goes back", () => {
    render(<EngineRoom initialProjectId="aquaveda-v0" />);
    press("4. Constraints");
    expect(screen.queryByRole("button", { name: /^Back to/ })).toBeNull();

    fireEvent.click(versions().getByRole("button", { name: /^v2/ }));
    expect(selected()).toBe("aquaveda-v2");
    expect(
      screen
        .getByRole("button", { name: "4. Constraints" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      versions()
        .getByRole("button", { name: /^v2/ })
        .getAttribute("aria-current"),
    ).toBe("true");
    expect(versions().getAllByRole("button")).toHaveLength(3);

    press(/^Back to AquaVeda v0 · Constraints/);
    expect(selected()).toBe("aquaveda-v0");
    expect(screen.queryByRole("button", { name: /^Back to/ })).toBeNull();
  });

  it("offers no version switcher for a project with one version", () => {
    render(<EngineRoom initialProjectId="devlens" />);
    expect(screen.queryByRole("navigation", { name: "Versions" })).toBeNull();
  });

  it("keeps empty states explicit on every version", () => {
    render(<EngineRoom initialProjectId="aquaveda-v1" />);
    press("4. Constraints");
    expect(screen.getByText(/No constraints are recorded/)).toBeTruthy();
    press("5. Tradeoffs");
    expect(screen.getByText(/No tradeoffs are recorded/)).toBeTruthy();
    press("3. History");
    expect(screen.getByText(/No observations are recorded/)).toBeTruthy();
  });
});

// Every frame is in the page; these read only the one a person is looking at.
const frame = () =>
  document.querySelector(
    "[data-scenario]:not([hidden]) [data-frame]:not([hidden])",
  ) as HTMLElement;
const session = (id: string) => frame().querySelector(`[data-item='${id}']`);

describe("Engine Room investigation", () => {
  it("is offered only where it exists, and says so elsewhere", () => {
    render(<EngineRoom initialProjectId="aquaveda-v1" />);
    expect(
      screen.queryByRole("button", { name: "Open investigation" }),
    ).toBeNull();
    expect(
      screen.getByText(/No investigation has been written for AquaVeda v1 yet/),
    ).toBeTruthy();
    fireEvent.click(versions().getByRole("button", { name: /^v2/ }));
    expect(
      screen.getByRole("button", { name: "Open investigation" }),
    ).toBeTruthy();
  });

  it("walks the source steps with pinned evidence", () => {
    render(<EngineRoom initialProjectId="aquaveda-v2" />);
    press("Open investigation");
    expect(screen.getAllByText("Verified in source").length).toBeGreaterThan(0);
    const evidence = within(screen.getByRole("list", { name: "Evidence" }));
    for (const link of evidence.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(
        /aquaveda-v2\/blob\/[0-9a-f]{40}\/.+#L\d+/,
      );
    }
    for (let i = 0; i < 5; i++) press("Next step");
    expect(
      screen
        .getByRole("button", { name: /6\. Pin the interleavings/ })
        .getAttribute("aria-current"),
    ).toBe("step");
    press("See interleaving model");
    expect(
      screen.getByRole("region", { name: "Interleaving model" }),
    ).toBeTruthy();
  });

  it("labels the model as modeled and shows S0 removed when the Admin lift completes", () => {
    render(<EngineRoom initialProjectId="aquaveda-v2" />);
    press("Open investigation");
    press("Interleaving model");
    expect(screen.getByText("Modeled")).toBeTruthy();
    expect(screen.getByText(/Nothing is running/)).toBeTruthy();
    expect(session("S0")).not.toBeNull(); // before the lift
    press(/2\. lift/);
    expect(session("S0")).toBeNull();
    expect(within(frame()).getByText("No sessions stored.")).toBeTruthy();
    press(/3\. login/);
    expect(session("S1")?.getAttribute("data-state")).toBe("accepted");
    press(/4\. resume/);
    expect(session("S1")?.getAttribute("data-state")).toBe("accepted");
    expect(session("S0")).toBeNull();
  });

  it("shows the failed-cleanup case as a separate scenario", () => {
    render(<EngineRoom initialProjectId="aquaveda-v2" />);
    press("Open investigation");
    press("Interleaving model");
    press("Cleanup fails");
    press(/2\. lift/);
    expect(session("S0")?.getAttribute("data-state")).toBe("rejected");
    press(/3\. login/);
    expect(session("S0")).toBeNull();
    expect(session("S1")).not.toBeNull();
  });

  it("states what was and was not run", () => {
    render(<EngineRoom initialProjectId="aquaveda-v2" />);
    press("Open investigation");
    press("Evidence and limits");
    expect(
      screen.getByText("Nothing was run for this investigation."),
    ).toBeTruthy();
    expect(screen.getByText(/No tests were run/)).toBeTruthy();
  });
});
