// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HaloQueueInvestigation } from ".";
import { REVISION, STAGES } from "./halo-queue-content";

afterEach(cleanup);
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("HaloTask queue investigation", () => {
  it("walks every stage and then reaches the failure paths", () => {
    render(<HaloQueueInvestigation />);
    for (const stage of STAGES) {
      expect(screen.getByRole("heading", { name: stage.claim })).toBeTruthy();
      press(stage === STAGES.at(-1) ? "See failure paths" : "Next stage");
    }
    press("Account switched");
    expect(screen.getByText("Not sent")).toBeTruthy();
    expect(screen.getByText(/Nothing is being sent/)).toBeTruthy();
  });

  it("pins source evidence to the reviewed revision", () => {
    for (const link of STAGES.flatMap((stage) => stage.evidence)) {
      expect(link.href).toContain(`/blob/${REVISION}/`);
    }
  });
});
