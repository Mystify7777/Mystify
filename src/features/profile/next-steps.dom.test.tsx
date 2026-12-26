// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileApp } from "@/features/profile/profile-app";

afterEach(cleanup);

describe("the end of the profile", () => {
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "leads on to projects and contact in %s mode",
    async (mode) => {
      const user = userEvent.setup();
      const leaveFor = vi.fn();
      render(
        <ProfileApp
          mode={mode}
          intent={null}
          navigate={() => {}}
          leaveFor={leaveFor}
        />,
      );
      await user.click(
        screen.getByRole("button", { name: /See the projects/ }),
      );
      await user.click(screen.getByRole("button", { name: /Get in touch/ }));
      expect(leaveFor.mock.calls).toEqual([["projects"], ["contact"]]);
    },
  );
});
