// @vitest-environment jsdom
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { ProjectView } from "@/features/projects/project-view";
import { buildProjectView } from "@/features/projects/view-model";

afterEach(cleanup);

describe("project screenshots", () => {
  it.each(["recruiter", "explorer"] as const)(
    "shows one responsive capture at a time in %s",
    async (mode) => {
      const user = userEvent.setup();
      render(
        <ProjectView
          model={buildProjectView(getProject("aquaveda-v2")!, mode)}
        />,
      );
      const gallery = within(
        screen.getByRole("region", { name: "AquaVeda v2 screenshots" }),
      );
      const first = gallery.getByRole("img");
      expect(first.getAttribute("src")).toContain("aquaveda-v2-learn.webp");
      expect(first.getAttribute("srcset")).toContain(
        "aquaveda-v2-learn-640.webp 640w",
      );
      expect(first.getAttribute("loading")).toBe("lazy");
      fireEvent.error(first);
      expect(gallery.getByText("Screenshot unavailable")).toBeTruthy();
      expect(gallery.queryByRole("link")).toBeNull();
      await user.click(gallery.getByRole("button", { name: "Next screen" }));
      const next = gallery.getByRole("img");
      expect(next.getAttribute("src")).toContain("aquaveda-v2-filter.webp");
      expect(gallery.getByRole("link").getAttribute("href")).toBe(
        next.getAttribute("src"),
      );
      await user.click(
        gallery.getByRole("button", { name: "Previous screen" }),
      );
      expect(gallery.getByRole("img").getAttribute("src")).toBe(
        first.getAttribute("src"),
      );
    },
  );
  it("only requests Engineer screenshots on demand", async () => {
    render(
      <ProjectView
        model={buildProjectView(getProject("aquaveda-v1")!, "engineer")}
      />,
    );
    expect(document.querySelector("img[src^='/projects/']")).toBeNull();
    await userEvent.click(screen.getByText(/Interface screenshots/));
    const image = await screen.findByRole("img", {
      name: /AquaVeda v1 Explore map/,
    });
    expect(image.getAttribute("src")).toContain("aquaveda-v1-home.webp");
  });
  it("leaves the written presentation available without a screenshot", () => {
    render(
      <ProjectView
        model={buildProjectView(getProject("good-finds")!, "explorer")}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Good Finds" }),
    ).toBeTruthy();
    expect(screen.queryByRole("region", { name: /screenshots/ })).toBeNull();
  });
});
