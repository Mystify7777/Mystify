// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { restorationRace } from "./content/aquaveda-restoration-race";
import { halotaskQueuePromise } from "./content/halotask-queue-promise";
import { stocksphereTransfer } from "./content/stocksphere-transfer";
import { InvestigationPanel } from "./panel";

afterEach(cleanup);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const record = (id: string) =>
  JSON.parse(
    document.querySelector(`script[data-investigation-record="${id}"]`)!
      .textContent!,
  );

describe("investigation panel: StockSphere", () => {
  it("walks the transfer, shows a rejected foreign shop and links the reviewed story", () => {
    const { container } = render(
      <InvestigationPanel
        investigation={stocksphereTransfer}
        projectName="StockSphere"
        defaultOpen
      />,
    );
    for (const step of stocksphereTransfer.steps) {
      expect(screen.getByRole("heading", { name: step.claim })).toBeTruthy();
      press(step.id === "history" ? "See transfer cases" : "Next step");
    }
    press("Existing destination SKU");
    press("2. after");
    const frame = container.querySelector<HTMLElement>(
      '[data-scenario="existing-destination"] [data-frame="after"]',
    )!;
    expect(frame.hidden).toBe(false);
    expect(within(frame).getByText("41")).toBeTruthy();
    expect(within(frame).getByText("16")).toBeTruthy();
    expect(within(frame).getByText("2")).toBeTruthy();
    press("Destination belongs to another owner");
    const rejection = container.querySelector<HTMLElement>(
      '[data-scenario="foreign-shop"] [data-frame="rejected"]',
    )!;
    expect(within(rejection).getByText("Access denied")).toBeTruthy();
    expect(within(rejection).getByText("0")).toBeTruthy();
    press("Evidence and limits");
    expect(screen.getByText(/five tests passed/)).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: /A Transfer Is Two Rows/ })
        .getAttribute("href"),
    ).toBe(stocksphereTransfer.source.story.href);
  });
});

describe("investigation panel: HaloTask Pro", () => {
  const show = (defaultOpen = true) =>
    render(
      <InvestigationPanel
        investigation={halotaskQueuePromise}
        projectName="HaloTask Pro"
        defaultOpen={defaultOpen}
      />,
    );

  it("walks every stage and then reaches the failure paths", () => {
    show();
    for (const step of halotaskQueuePromise.steps) {
      expect(screen.getByRole("heading", { name: step.claim })).toBeTruthy();
      press(
        step === halotaskQueuePromise.steps.at(-1)
          ? "See failure paths"
          : "Next step",
      );
    }
    press("Account switched");
    expect(screen.getByText("Not sent")).toBeTruthy();
    expect(screen.getByText(/nothing is being sent/i)).toBeTruthy();
  });

  it("starts closed and opens on request", () => {
    show(false);
    const toggle = screen.getByRole("button", { name: "Open investigation" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(
      screen
        .getByRole("button", { name: "Close investigation" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("keeps every step, outcome and limit in the page, shown or not", () => {
    const { container } = show(false);
    for (const step of halotaskQueuePromise.steps)
      expect(container.querySelector(`[data-step="${step.id}"]`)).toBeTruthy();
    for (const scenario of halotaskQueuePromise.model.scenarios)
      expect(
        container.querySelector(`[data-scenario="${scenario.id}"]`),
      ).toBeTruthy();
    for (const limit of halotaskQueuePromise.limits)
      expect(container.textContent).toContain(limit);
  });

  it("shows one step at a time and labels it", () => {
    const { container } = show();
    const visible = [...container.querySelectorAll("[data-step]")].filter(
      (node) => !(node as HTMLElement).hidden,
    );
    expect(visible).toHaveLength(1);
    expect(visible[0].getAttribute("data-step")).toBe("persist");
    expect(visible[0].querySelector("[data-basis]")?.textContent).toBe(
      "Verified in source",
    );
  });

  it("embeds the whole record as JSON a program can read", () => {
    show(false);
    const data = record("halotask-queue-promise");
    expect(data.schema).toBe("mystify.investigation/1");
    expect(data.steps).toHaveLength(5);
    expect(data.model.scenarios).toHaveLength(6);
    expect(data.limits).toEqual(halotaskQueuePromise.limits);
  });

  it("says what was run, with its date", () => {
    show();
    press("Evidence and limits");
    expect(screen.getByText(/What was run on 10 December 2026/)).toBeTruthy();
  });

  it("copies the record, or says copying is unavailable", async () => {
    show();
    press("Evidence and limits");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    press("Copy this investigation as JSON");
    await screen.findByText("Copied.");
    expect(JSON.parse(writeText.mock.calls[0][0]).id).toBe(
      "halotask-queue-promise",
    );

    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) },
    });
    press("Copy this investigation as JSON");
    await screen.findByText(/Copying is not available here/);
  });
});

describe("investigation panel: AquaVeda restoration race", () => {
  it("shows modeled frames with computed refresh outcomes", () => {
    const { container } = render(
      <InvestigationPanel
        investigation={restorationRace}
        projectName="AquaVeda v2"
        defaultOpen
      />,
    );
    press("Interleaving model");
    press("Cleanup fails");
    press("2. lift");
    const frame = container.querySelector(
      '[data-scenario="cleanup-fails"] [data-frame="lift"]',
    ) as HTMLElement;
    expect(frame.hidden).toBe(false);
    const session = within(frame).getByText(/S0 issued at generation 0/);
    expect(session.getAttribute("data-state")).toBe("rejected");
    expect(screen.getAllByText("Modeled").length).toBeGreaterThan(0);
  });

  it("states that nothing was run", () => {
    render(
      <InvestigationPanel
        investigation={restorationRace}
        projectName="AquaVeda v2"
        defaultOpen
      />,
    );
    press("Evidence and limits");
    expect(
      screen.getByText("Nothing was run for this investigation."),
    ).toBeTruthy();
  });
});
