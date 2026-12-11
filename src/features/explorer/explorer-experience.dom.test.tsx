// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExplorerExperience } from "@/features/explorer";

afterEach(cleanup);

const cards = () =>
  [...document.querySelectorAll("[data-explorer-card]")].map((node) =>
    node.getAttribute("data-explorer-card"),
  );
const card = (id: string) =>
  document.querySelector(`[data-explorer-card="${id}"]`) as HTMLElement;
const chip = (name: RegExp) => screen.getByRole("button", { name });

describe("ExplorerExperience (real registry)", () => {
  it("shows every registry project, including each AquaVeda version", () => {
    render(<ExplorerExperience />);
    expect(cards().sort()).toEqual(
      [
        "aquaveda-v0",
        "aquaveda-v1",
        "aquaveda-v2",
        "cybershield",
        "devlens",
        "good-finds",
        "halotask",
        "mystify",
        "shopstock",
        "stocksphere",
        "sweety",
        "word-wizards",
      ].sort(),
    );
    expect(screen.getByRole("status").textContent).toBe("12 projects");
  });

  it("filters by technology and reports the count", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(chip(/^IndexedDB/));
    expect(cards().sort()).toEqual(["halotask", "shopstock"]);
    expect(screen.getByRole("status").textContent).toBe("2 of 12 projects");
  });

  it("filters by status as recorded", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(chip(/^Planned/));
    expect(cards()).toEqual(["good-finds"]);
  });

  it("narrows to projects with version history", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(chip(/^Has version history/));
    expect(cards().sort()).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
  });

  it("shows an empty state that can be cleared", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.type(screen.getByLabelText(/search projects/i), "zzzz-nothing");
    expect(cards()).toEqual([]);
    const empty = document.querySelector('[data-explorer-empty="filters"]')!;
    expect(empty.textContent).toContain("No projects match these filters.");

    await user.click(
      within(empty as HTMLElement).getByRole("button", {
        name: /clear filters/i,
      }),
    );
    expect(cards()).toHaveLength(12);
  });

  it("walks an AquaVeda version chain without flattening it", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("aquaveda-v1"));
    const inspector = document.querySelector("[data-explorer-inspector]")!;
    expect(inspector.getAttribute("data-explorer-inspector")).toBe(
      "aquaveda-v1",
    );
    expect(
      [...inspector.querySelectorAll("ol > li")].map((li) =>
        li.textContent?.slice(0, 2),
      ),
    ).toEqual(["v0", "v1", "v2"]);

    await user.click(
      inspector.querySelector('[data-explorer-evolution="aquaveda-v2"]')!,
    );
    expect(
      document
        .querySelector("[data-explorer-inspector]")!
        .getAttribute("data-explorer-inspector"),
    ).toBe("aquaveda-v2");
  });

  it("relates projects only by shared technologies, and says so", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("halotask"));
    const related = [
      ...document.querySelectorAll("[data-explorer-related]"),
    ].map((node) => node.getAttribute("data-explorer-related"));
    expect(related).toContain("shopstock");
    expect(related).not.toContain("stocksphere"); // no overlap in the data
    expect(screen.getByText(/not a claim about similar design/i)).toBeTruthy();
  });

  it("clears filters when a related project would otherwise be hidden", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("halotask"));
    await user.click(chip(/^Completed/)); // hides halotask's active relatives
    expect(cards()).not.toContain("shopstock");

    await user.click(
      document.querySelector('[data-explorer-related="shopstock"]')!,
    );
    expect(cards()).toContain("shopstock");
    expect(
      document
        .querySelector("[data-explorer-inspector]")!
        .getAttribute("data-explorer-inspector"),
    ).toBe("shopstock");
  });

  it("states missing technologies instead of inventing them", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("good-finds"));
    const inspector = document.querySelector("[data-explorer-inspector]")!;
    expect(inspector.textContent).toContain("No technologies are recorded");
    expect(inspector.textContent).toContain("overlap can’t be assessed");
  });

  it("offers no open action unless the host provides one", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ExplorerExperience />);
    await user.click(card("cybershield"));
    expect(
      screen.queryByRole("button", { name: /open full project/i }),
    ).toBeNull();
    unmount();

    const onOpenProject = vi.fn();
    render(<ExplorerExperience onOpenProject={onOpenProject} />);
    await user.click(card("cybershield"));
    await user.click(
      screen.getByRole("button", { name: /open full project/i }),
    );
    expect(onOpenProject).toHaveBeenCalledWith("cybershield");
  });

  it("never states that a project is live", () => {
    render(<ExplorerExperience />);
    expect(document.body.textContent).not.toMatch(/\blive\b/i);
  });
});

describe("ExplorerExperience focus", () => {
  const close = () => screen.getByRole("button", { name: /^close$/i });

  it("moves focus into the inspector on open and back to its card on close", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("cybershield"));
    expect(document.activeElement?.id).toBe("explorer-inspector-title");

    await user.click(close());
    expect(document.querySelector("[data-explorer-inspector]")).toBeNull();
    expect(document.activeElement).toBe(card("cybershield"));
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    card("devlens").focus();
    await user.keyboard("{Enter}");
    expect(document.activeElement?.id).toBe("explorer-inspector-title");
    await user.tab(); // heading -> Close
    expect(document.activeElement).toBe(close());
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(card("devlens"));
  });

  it("returns to the originating card after following related links", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("halotask"));
    await user.click(
      document.querySelector('[data-explorer-related="shopstock"]')!,
    );
    await user.click(close());
    expect(document.activeElement).toBe(card("halotask"));
  });

  it("falls back to the search field if filters hid the originating card", async () => {
    const user = userEvent.setup();
    render(<ExplorerExperience />);

    await user.click(card("halotask"));
    await user.type(screen.getByLabelText(/search projects/i), "cyber");
    expect(card("halotask")).toBeNull();

    await user.click(close());
    expect(document.activeElement).toBe(
      screen.getByLabelText(/search projects/i),
    );
  });
});

describe("ExplorerExperience (empty registry)", () => {
  it("renders a clear empty state", () => {
    render(<ExplorerExperience projects={[]} />);
    expect(
      document.querySelector('[data-explorer-empty="registry"]')?.textContent,
    ).toContain("no projects in the registry");
    expect(cards()).toEqual([]);
  });
});

describe("ExplorerExperience browse modes", () => {
  const mode = (name: string) =>
    within(screen.getByRole("group", { name: "Browse by" })).getByRole(
      "button",
      { name },
    );

  it("lists the AquaVeda chain oldest first", async () => {
    render(<ExplorerExperience />);
    await userEvent.click(mode("Version history"));
    expect(cards()).toEqual(["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]);
  });

  it("groups by technology with unique ids and returns focus to the card used", async () => {
    render(<ExplorerExperience />);
    await userEvent.click(mode("Technology"));
    expect(
      screen.getByRole("region", { name: "No technologies recorded" }),
    ).toBeTruthy();
    const ids = [...document.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);

    const repeats = document.querySelectorAll<HTMLElement>(
      '[data-explorer-card="cybershield"]',
    );
    const last = repeats[repeats.length - 1];
    expect(repeats.length).toBeGreaterThan(1);
    await userEvent.click(last);
    await userEvent.click(screen.getByRole("button", { name: /^close$/i }));
    expect(document.activeElement).toBe(last);
  });
});
