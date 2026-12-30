// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveProject } from "@/features/live/live-projects";
import { LiveProjectFrame } from "@/features/live/live-project-window";

const project = (id: string): LiveProject => ({
  projectId: id,
  title: `Project ${id}`,
  url: `https://${id}.example`,
  verified: true,
  windowId: `live:${id}`,
});

const answer = (body: unknown, ok = true) =>
  vi.fn().mockResolvedValue({ ok, json: async () => body });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LiveProjectFrame", () => {
  it("shows the themed panel, not an error page, for a site that refuses framing", async () => {
    vi.stubGlobal(
      "fetch",
      answer({ embeddable: false, reason: "X-Frame-Options: DENY" }),
    );
    render(<LiveProjectFrame project={project("refuses")} />);

    expect(
      await screen.findByText("Project refuses doesn’t allow embedding"),
    ).toBeTruthy();
    expect(screen.getByText("X-Frame-Options: DENY")).toBeTruthy();
    expect(screen.queryByTitle("Project refuses")).toBeNull();
    const link = screen.getByRole("link", { name: /Open in new tab/ });
    expect(link.getAttribute("href")).toBe("https://refuses.example");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("holds the frame back while it checks, then shows it for an allowed site", async () => {
    let finish!: (value: unknown) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    );
    render(<LiveProjectFrame project={project("allows")} />);

    expect(
      screen.getByText(/Checking that this site can be shown/),
    ).toBeTruthy();
    expect(screen.queryByTitle("Project allows")).toBeNull();

    finish({ ok: true, json: async () => ({ embeddable: true }) });
    const frame = (await screen.findByTitle(
      "Project allows",
    )) as HTMLIFrameElement;
    expect(frame.getAttribute("src")).toBe("https://allows.example");
  });

  it("tries the frame when the check cannot tell, or cannot be made", async () => {
    vi.stubGlobal("fetch", answer({ embeddable: null }));
    const { unmount } = render(
      <LiveProjectFrame project={project("unsure")} />,
    );
    expect(await screen.findByTitle("Project unsure")).toBeTruthy();
    unmount();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    render(<LiveProjectFrame project={project("offline")} />);
    expect(await screen.findByTitle("Project offline")).toBeTruthy();
    const fallback = screen.getByRole("link", { name: /Open in new tab/ });
    expect(fallback.getAttribute("href")).toBe("https://offline.example");
    expect(fallback.getAttribute("target")).toBe("_blank");
  });

  it("tries the frame when the route answers with an error", async () => {
    vi.stubGlobal("fetch", answer({ error: "boom" }, false));
    render(<LiveProjectFrame project={project("broken")} />);

    expect(await screen.findByTitle("Project broken")).toBeTruthy();
  });

  it("remembers a definite answer, so a reopened window needs no new check", async () => {
    const fetchSpy = answer({
      embeddable: false,
      reason: "X-Frame-Options: DENY",
    });
    vi.stubGlobal("fetch", fetchSpy);
    const first = render(<LiveProjectFrame project={project("twice")} />);
    await screen.findByText(/doesn’t allow embedding/);
    first.unmount();

    render(<LiveProjectFrame project={project("twice")} />);

    expect(screen.getByText(/doesn’t allow embedding/)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledOnce();
  });
});
