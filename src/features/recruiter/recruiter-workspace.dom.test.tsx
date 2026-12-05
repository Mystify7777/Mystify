// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecruiterWorkspace } from "@/features/recruiter/recruiter-workspace";

afterEach(cleanup);

describe("recruiter workspace interactions", () => {
  it("hands the project id to the shell-owned callback and nothing else", async () => {
    const onViewProject = vi.fn();
    const user = userEvent.setup();
    render(<RecruiterWorkspace onViewProject={onViewProject} />);

    await user.click(
      screen.getByRole("button", { name: "View Project: CyberShield" }),
    );

    expect(onViewProject).toHaveBeenCalledOnce();
    expect(onViewProject).toHaveBeenCalledWith("cybershield");
  });

  it("does not throw when no shell callback is provided", async () => {
    const user = userEvent.setup();
    render(<RecruiterWorkspace />);

    await user.click(
      screen.getByRole("button", { name: "View Project: HaloTask Pro" }),
    );
  });

  it("reveals the cross-project explanation on demand without touching other sections", async () => {
    const user = userEvent.setup();
    render(<RecruiterWorkspace />);
    const toggle = screen.getByRole("button", {
      name: /See why this emerged/,
    });
    const target = () =>
      document.getElementById(toggle.getAttribute("aria-controls") ?? "");

    // aria-controls resolves while collapsed, and the target is hidden.
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(target()).not.toBeNull();
    expect(target()?.hidden).toBe(true);

    await user.click(toggle);

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(target()?.hidden).toBe(false);
    expect(
      screen.getByText(/pattern is derived from the project theses/),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: /^View Project/ }),
    ).toHaveLength(3);

    await user.click(toggle);

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(target()).not.toBeNull();
    expect(target()?.hidden).toBe(true);
  });
});
