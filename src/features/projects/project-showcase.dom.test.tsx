// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getProject, getProjects } from "@/data/registry/store";
import { getCaseStudy } from "@/features/projects/case-studies";
import { buildProjectActions } from "@/features/projects/project-actions";
import type { ProjectMedia } from "@/features/projects/project-media";
import { ProjectShowcase } from "@/features/projects/project-showcase";
import { buildShowcase } from "@/features/projects/showcase-model";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
});

const handlers = () => ({
  onSelectProject: vi.fn(),
  onBrowseAll: vi.fn(),
});
const beat = (id: string) =>
  document.querySelector<HTMLElement>(`[data-chapter="${id}"]`)!;

const image = (src: string, extra = {}) => ({
  src,
  alt: "A screen",
  width: 1600,
  height: 1000,
  ...extra,
});

describe("Projects showcase", () => {
  it("is violet in Explorer and amber in Recruiter, over the same first project", () => {
    for (const [mode, tone] of [
      ["explorer", "violet"],
      ["recruiter", "amber"],
    ] as const) {
      const view = render(<ProjectShowcase mode={mode} {...handlers()} />);
      const story = screen.getByRole("region", { name: "Projects showcase" });
      expect(story.getAttribute("data-tone")).toBe(tone);
      expect(
        within(beat("aquaveda-v2:identity")).getByRole("heading", { level: 2 })
          .textContent,
      ).toBe("AquaVeda v2");
      view.unmount();
    }
  });

  it("reuses main screens only for the capabilities they illustrate", () => {
    const view = render(<ProjectShowcase mode="explorer" {...handlers()} />);
    expect(
      within(beat("cybershield:feature-3"))
        .getByRole("img")
        .getAttribute("src"),
    ).toContain("cybershield-trustscan-result.webp");
    expect(within(beat("stocksphere:feature-1")).queryByRole("img")).toBeNull();
    view.rerender(<ProjectShowcase mode="recruiter" {...handlers()} />);
    expect(
      within(beat("stocksphere:proof")).getByRole("img").getAttribute("src"),
    ).toContain("stocksphere-inventory-dashboard.webp");
  });

  it("has one chapter dot per beat", () => {
    render(<ProjectShowcase mode="explorer" {...handlers()} />);
    const expected = buildShowcase(getProjects(), "explorer").length;
    expect(
      screen
        .getByRole("navigation", { name: "Projects showcase chapters" })
        .querySelectorAll("button"),
    ).toHaveLength(expected);
  });

  it("says plainly where a screenshot is pending, and what it should show", () => {
    render(<ProjectShowcase mode="explorer" {...handlers()} media={{}} />);
    const frame = beat("halotask:identity").querySelector(
      '[data-media="pending"]',
    )!;
    expect(frame.textContent).toContain("Screenshot pending");
    expect(frame.textContent).toContain("HaloTask Pro: main screen");

    const first = getCaseStudy("halotask")!.capabilities![0];
    const feature = beat("halotask:feature-1").querySelector(
      '[data-media="pending"]',
    )!;
    expect(feature.textContent).toContain(first.title);
    expect(feature.textContent).toContain(first.detail);
  });

  it("opens a project's detail first, and never launches it from a chapter title", async () => {
    const user = userEvent.setup();
    const props = handlers();
    const onLaunchLive = vi.fn();
    render(
      <ProjectShowcase
        mode="explorer"
        {...props}
        onLaunchLive={onLaunchLive}
      />,
    );

    await user.click(
      within(beat("cybershield:identity")).getByRole("button", {
        name: /View details/,
      }),
    );
    expect(props.onSelectProject).toHaveBeenCalledWith("cybershield");
    expect(onLaunchLive).not.toHaveBeenCalled();
  });

  it("offers Open project only for a verified deployment, and only with a handler", async () => {
    const user = userEvent.setup();
    const onLaunchLive = vi.fn();
    const { rerender } = render(
      <ProjectShowcase
        mode="explorer"
        {...handlers()}
        onLaunchLive={onLaunchLive}
      />,
    );
    for (const id of [
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]) {
      const live = buildProjectActions(getProject(id)!).live;
      const button = within(beat(`${id}:identity`)).queryByRole("button", {
        name: "Open project",
      });
      expect(button !== null, id).toBe(!!live);
    }
    await user.click(
      within(beat("cybershield:identity")).getByRole("button", {
        name: "Open project",
      }),
    );
    expect(onLaunchLive).toHaveBeenCalledWith("cybershield");

    rerender(<ProjectShowcase mode="explorer" {...handlers()} />);
    expect(screen.queryByRole("button", { name: "Open project" })).toBeNull();
  });

  it("ends on the rest of the work, each opening its detail, then the index", async () => {
    const user = userEvent.setup();
    const props = handlers();
    render(<ProjectShowcase mode="recruiter" {...props} />);

    const more = within(beat("more"));
    await user.click(more.getByRole("button", { name: /DevLens/ }));
    expect(props.onSelectProject).toHaveBeenCalledWith("devlens");
    await user.click(more.getByRole("button", { name: /Browse all projects/ }));
    expect(props.onBrowseAll).toHaveBeenCalledOnce();
  });

  it("gives Recruiter a single proof beat where Explorer gets feature beats and history", () => {
    const { unmount } = render(
      <ProjectShowcase mode="recruiter" {...handlers()} />,
    );
    expect(
      document.querySelectorAll('[data-beat="proof"]').length,
    ).toBeGreaterThan(0);
    expect(document.querySelector('[data-beat="feature"]')).toBeNull();
    expect(document.querySelector('[data-beat="history"]')).toBeNull();
    unmount();

    render(<ProjectShowcase mode="explorer" {...handlers()} />);
    expect(document.querySelector('[data-beat="feature"]')).not.toBeNull();
    expect(document.querySelector('[data-beat="proof"]')).toBeNull();
    expect(
      within(beat("aquaveda-v2:history")).getAllByRole("listitem").length,
    ).toBeGreaterThanOrEqual(3);
  });
});

describe("Projects showcase media", () => {
  const title = getCaseStudy("halotask")!.capabilities![0].title;
  const media: Record<string, ProjectMedia> = {
    halotask: {
      hero: image("/projects/halotask/hero.webp", {
        caption: "The task list.",
      }),
      features: [{ ...image("/projects/halotask/f1.webp"), capability: title }],
    },
  };

  it("shows a supplied screenshot lazily, sized, with its alt text and caption", () => {
    render(<ProjectShowcase mode="explorer" {...handlers()} media={media} />);
    const frame = within(beat("halotask:identity"));
    const picture = frame.getByRole("img", { name: "A screen" });

    expect(picture.getAttribute("src")).toBe("/projects/halotask/hero.webp");
    expect(picture.getAttribute("loading")).toBe("lazy");
    expect(picture.getAttribute("width")).toBe("1600");
    expect(frame.getByText("The task list.")).toBeTruthy();
    expect(
      beat("halotask:identity").querySelector('[data-media="pending"]'),
    ).toBeNull();
    // A beat without a screenshot is still honest about it.
    expect(
      beat("halotask:feature-2").querySelector('[data-media="pending"]'),
    ).not.toBeNull();
  });

  it("falls back to a labelled frame when a screenshot fails to load", () => {
    render(<ProjectShowcase mode="explorer" {...handlers()} media={media} />);
    const picture = within(beat("halotask:identity")).getByRole("img");

    fireEvent.error(picture);

    expect(beat("halotask:identity").textContent).toContain(
      "Screenshot unavailable",
    );
    expect(within(beat("halotask:identity")).queryByRole("img")).toBeNull();
  });

  it("plays a clip muted and looping, and shows only its poster when motion is reduced", () => {
    const clip = {
      sources: [
        { src: "/projects/halotask/demo.webm", type: "video/webm" as const },
        { src: "/projects/halotask/demo.mp4", type: "video/mp4" as const },
      ],
      poster: image("/projects/halotask/demo-poster.webp", {
        alt: "The clip's first frame",
      }),
      capability: title,
    };
    const withClip = { halotask: { ...media.halotask, clip } };

    const first = render(
      <ProjectShowcase mode="explorer" {...handlers()} media={withClip} />,
    );
    const video = beat("halotask:feature-1").querySelector("video")!;
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.getAttribute("preload")).toBe("none");
    expect(video.getAttribute("poster")).toBe(
      "/projects/halotask/demo-poster.webp",
    );
    expect([...video.querySelectorAll("source")].map((s) => s.type)).toEqual([
      "video/webm",
      "video/mp4",
    ]);
    first.unmount();

    document.documentElement.dataset.motion = "reduced";
    act(() => undefined);
    render(
      <ProjectShowcase mode="explorer" {...handlers()} media={withClip} />,
    );
    expect(beat("halotask:feature-1").querySelector("video")).toBeNull();
    expect(
      within(beat("halotask:feature-1")).getByRole("img", {
        name: "The clip's first frame",
      }),
    ).toBeTruthy();
  });

  describe("while the preference changes", () => {
    const clip = () => {
      const title = getCaseStudy("halotask")!.capabilities![0].title;
      return {
        halotask: {
          clip: {
            sources: [
              {
                src: "/projects/halotask/demo.mp4",
                type: "video/mp4" as const,
              },
            ],
            poster: image("/projects/halotask/demo-poster.webp", {
              alt: "The clip's first frame",
            }),
            capability: title,
          },
        },
      };
    };
    const playing = () => beat("halotask:feature-1").querySelector("video");
    const still = () =>
      within(beat("halotask:feature-1")).queryByRole("img", {
        name: "The clip's first frame",
      });

    it("stops a playing clip when the Observatory's motion toggle is switched to reduced, and resumes it", async () => {
      render(
        <ProjectShowcase mode="explorer" {...handlers()} media={clip()} />,
      );
      await waitFor(() => expect(playing()).not.toBeNull());

      act(() => {
        document.documentElement.dataset.motion = "reduced";
      });
      await waitFor(() => expect(playing()).toBeNull());
      expect(still()).not.toBeNull();

      act(() => {
        delete document.documentElement.dataset.motion;
      });
      await waitFor(() => expect(playing()).not.toBeNull());
      expect(still()).toBeNull();
    });

    it("follows the system setting when it changes", async () => {
      const listeners: (() => void)[] = [];
      const query = {
        matches: false,
        addEventListener: (_: string, fn: () => void) => listeners.push(fn),
        removeEventListener: vi.fn(),
      };
      vi.stubGlobal("matchMedia", () => query);
      render(
        <ProjectShowcase mode="explorer" {...handlers()} media={clip()} />,
      );
      await waitFor(() => expect(playing()).not.toBeNull());

      query.matches = true;
      act(() => listeners.forEach((listener) => listener()));
      await waitFor(() => expect(playing()).toBeNull());
      vi.unstubAllGlobals();
    });

    it("follows a data saver being switched on", async () => {
      const link = Object.assign(new EventTarget(), { saveData: false });
      Object.defineProperty(navigator, "connection", {
        value: link,
        configurable: true,
      });
      render(
        <ProjectShowcase mode="explorer" {...handlers()} media={clip()} />,
      );
      await waitFor(() => expect(playing()).not.toBeNull());

      link.saveData = true;
      act(() => {
        link.dispatchEvent(new Event("change"));
      });
      await waitFor(() => expect(playing()).toBeNull());
      Reflect.deleteProperty(navigator, "connection");
    });

    it("stops listening when the clip goes away", async () => {
      const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
      const view = render(
        <ProjectShowcase mode="explorer" {...handlers()} media={clip()} />,
      );
      await waitFor(() => expect(playing()).not.toBeNull());
      view.unmount();
      expect(disconnect).toHaveBeenCalled();
      disconnect.mockRestore();
    });
  });
});
