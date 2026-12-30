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
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));
vi.mock("@/features/mode-boot", () => ({
  ModeBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const reset = (mode: ObservatoryMode | null) =>
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );

const renderShell = (mode: ObservatoryMode) => {
  window.localStorage.setItem("observatory.mode", mode);
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width: 1024px"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
  vi.unstubAllGlobals();
});

const dockRoot = () =>
  screen
    .getByRole("navigation", { name: "Applications" })
    .closest<HTMLElement>("[data-chrome-zone='bottom']") as HTMLElement;
// The whole dock: the scrolling app buttons plus Commands beside them.
const dock = () => within(dockRoot());
const dockButton = (name: string) => dock().getByRole("button", { name });
const notice = () =>
  screen.queryByRole("dialog", { name: "Not available here" });

describe("dock launchers", () => {
  it("dismisses More on outside clicks and restores focus on Escape", async () => {
    const user = renderShell("explorer");
    act(() => {
      const { openWindow } = useObservatoryStore.getState();
      openWindow({ id: "lab", appId: "lab", title: "Lab" });
      openWindow({
        id: "certifications",
        appId: "certifications",
        title: "Credentials",
      });
    });
    const more = dock().getByRole("button", { name: /More/ });
    expect(dock().getAllByRole("button")).toHaveLength(10);
    await user.click(more);
    expect(
      screen
        .getByRole("list", { name: "More open windows" })
        .contains(document.activeElement),
    ).toBe(true);
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(more);
    await user.click(more);
    await user.click(document.body);
    expect(more.getAttribute("aria-expanded")).toBe("false");
  });
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "keeps the canonical order in %s mode, with Commands last",
    (mode) => {
      renderShell(mode);

      expect(
        dock()
          .getAllByRole("button")
          .map((button) => button.textContent),
      ).toEqual([
        "Profile",
        "Projects",
        ...(mode === "explorer" ? ["Discover", "Journey", "Index"] : []),
        "Engine Room",
        "Terminal",
        ...(mode === "explorer" ? [] : ["Lab", "Credentials", "Assistant"]),
        "Trash",
        "Commands",
      ]);
    },
  );

  it.each(["recruiter", "explorer"] as const)(
    "restricts the Engine Room in %s mode",
    (mode) => {
      renderShell(mode);

      expect(dockButton("Engine Room").getAttribute("data-state")).toBe(
        "restricted",
      );
    },
  );

  it("marks a minimized window as open, not active", async () => {
    const user = renderShell("explorer");
    await user.click(dockButton("Terminal"));

    await user.click(screen.getByRole("button", { name: "Minimize Terminal" }));
    expect(dockButton("Terminal").getAttribute("data-state")).toBe("open");

    await user.click(dockButton("Terminal"));
    expect(dockButton("Terminal").getAttribute("data-state")).toBe("active");
    expect(useObservatoryStore.getState().windows).toHaveLength(1);
  });
});

// The tooltip is the one match that is not inside a dock button.
const tooltips = (text: string) =>
  screen.queryAllByText(text).filter((el) => !el.closest("button"));

describe("dock hover names", () => {
  it.each([
    ["recruiter", "About Me"],
    ["explorer", "Identity Archive"],
    ["engineer", "Profile"],
  ] as const)("names Profile for %s mode", async (mode, name) => {
    const user = renderShell(mode);

    await user.hover(dockButton("Profile"));

    await waitFor(() => expect(tooltips(name)).toHaveLength(1), {
      timeout: 1000,
    });
    // The visible label stays the accessible name.
    expect(dockButton("Profile").textContent).toBe("Profile");

    await user.unhover(dockButton("Profile"));
    expect(tooltips(name)).toHaveLength(0);
  });

  it("says why a locked item is locked", async () => {
    const user = renderShell("recruiter");

    await user.hover(dockButton("Engine Room"));

    expect(
      await screen.findByText(
        /Available in Engineer mode/,
        {},
        { timeout: 1000 },
      ),
    ).toBeTruthy();
  });
});

describe("dock keyboard navigation", () => {
  const buttons = () => dock().getAllByRole("button");
  // Put keyboard focus on the dock's Tab stop, as tabbing into it would.
  const tabToDock = async (user: ReturnType<typeof renderShell>) => {
    await user.click(document.body);
    act(() =>
      buttons()
        .find((b) => b.tabIndex === 0)
        ?.focus(),
    );
  };

  it("is a single Tab stop", () => {
    renderShell("engineer");

    expect(buttons().filter((b) => b.tabIndex === 0)).toHaveLength(1);
  });

  it("moves with the arrow keys, Home and End, and wraps", async () => {
    const user = renderShell("engineer");
    const all = buttons();

    await tabToDock(user);
    // Tab lands on the dock's single stop.
    const first = all.find((b) => b === document.activeElement);
    expect(first).toBe(all[0]);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(all[1]);
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(all[all.length - 1]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(all[0]);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(all[all.length - 1]);
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(all[0]);
  });

  it("returns to the last focused item when tabbing back in", async () => {
    const user = renderShell("engineer");
    const all = buttons();

    await tabToDock(user);
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(all.filter((b) => b.tabIndex === 0)).toEqual([all[2]]);
  });

  it("speaks the mode name on keyboard focus, and only when it adds a name", async () => {
    const explorer = renderShell("explorer");
    await tabToDock(explorer);
    expect(
      screen.getByText("Identity Archive", { selector: '[role="status"]' }),
    ).toBeTruthy();
    cleanup();

    const engineer = renderShell("engineer");
    await tabToDock(engineer);
    expect(
      screen.queryByText("Profile", { selector: '[role="status"]' }),
    ).toBeNull();
  });

  it("hides the tooltip on Escape", async () => {
    const user = renderShell("explorer");

    await tabToDock(user);
    await waitFor(() => expect(tooltips("Identity Archive")).toHaveLength(1));
    await user.keyboard("{Escape}");
    expect(tooltips("Identity Archive")).toHaveLength(0);
  });
});

describe("dock reordering", () => {
  const names = () =>
    dock()
      .getAllByRole("button")
      .map((button) => button.textContent);
  const focusItem = (name: string) => act(() => dockButton(name).focus());

  it("moves an item with Alt+Arrow, keeps focus, and says where it went", async () => {
    const user = renderShell("engineer");
    const before = names();

    focusItem("Projects");
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");

    const after = names();
    expect(after.indexOf("Projects")).toBe(before.indexOf("Projects") + 1);
    expect(document.activeElement).toBe(dockButton("Projects"));
    expect(
      screen.getByText(/Projects moved to position 3 of/, {
        selector: '[role="status"]',
      }),
    ).toBeTruthy();
  });

  it("does not move past either end", async () => {
    const user = renderShell("engineer");
    const before = names();

    focusItem("Profile");
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");

    expect(names()).toEqual(before);
  });

  it("keeps Trash and Commands in place", async () => {
    const user = renderShell("engineer");

    focusItem("Assistant");
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");

    const after = names();
    expect(after.slice(-2)).toEqual(["Trash", "Commands"]);
  });

  it("remembers the order for Engineer across a reload", async () => {
    const user = renderShell("engineer");
    focusItem("Projects");
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    const moved = names();
    cleanup();

    renderShell("engineer");

    expect(names()).toEqual(moved);
  });

  it("falls back to the default order when the saved one is stale", () => {
    window.localStorage.setItem(
      "observatory.dockOrder",
      JSON.stringify(["lab", "gone"]),
    );
    const before = (() => {
      renderShell("engineer");
      const list = names();
      cleanup();
      return list;
    })();
    window.localStorage.removeItem("observatory.dockOrder");
    renderShell("engineer");

    expect(before).toEqual(names());
  });

  it("is fixed in Recruiter mode", async () => {
    const user = renderShell("recruiter");
    const before = names();

    focusItem("Projects");
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");

    expect(names()).toEqual(before);
    expect(window.localStorage.getItem("observatory.dockOrder")).toBeNull();
  });
});

describe("dock arc", () => {
  // jsdom has no layout, so give the dock one: 64px per item, 640px wide.
  const layout = (scrollWidth: number, clientWidth: number) => {
    const proto = HTMLElement.prototype;
    const original = {
      left: Object.getOwnPropertyDescriptor(proto, "offsetLeft"),
      width: Object.getOwnPropertyDescriptor(proto, "offsetWidth"),
      scroll: Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth"),
      client: Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth"),
    };
    Object.defineProperty(proto, "offsetLeft", {
      configurable: true,
      get(this: HTMLElement) {
        return (
          8 + Array.from(this.parentElement?.children ?? []).indexOf(this) * 64
        );
      },
    });
    Object.defineProperty(proto, "offsetWidth", {
      configurable: true,
      get: () => 60,
    });
    Object.defineProperty(Element.prototype, "scrollWidth", {
      configurable: true,
      get(this: Element) {
        return this.tagName === "NAV" ? scrollWidth : 0;
      },
    });
    Object.defineProperty(Element.prototype, "clientWidth", {
      configurable: true,
      get(this: Element) {
        return this.tagName === "NAV" ? clientWidth : 0;
      },
    });
    return () => {
      for (const [target, key, desc] of [
        [proto, "offsetLeft", original.left],
        [proto, "offsetWidth", original.width],
        [Element.prototype, "scrollWidth", original.scroll],
        [Element.prototype, "clientWidth", original.client],
      ] as const) {
        if (desc) Object.defineProperty(target, key, desc);
        else delete (target as unknown as Record<string, unknown>)[key];
      }
    };
  };
  const rises = () =>
    within(screen.getByRole("navigation", { name: "Applications" }))
      .getAllByRole("button")
      .map((button) => parseFloat(button.style.getPropertyValue("--arc-y")));

  it("lifts icons by their position, highest in the middle, never above 4px", () => {
    const restore = layout(640, 640);
    try {
      renderShell("engineer");
      const values = rises();
      const middle = Math.floor(values.length / 2);

      expect(Math.max(...values)).toBeLessThanOrEqual(4);
      expect(values[middle]).toBeGreaterThan(values[0] ?? 0);
      expect(values[middle]).toBeGreaterThan(values[values.length - 1] ?? 0);
    } finally {
      restore();
    }
  });

  it("scrolls keyboard focus clear of Commands on a narrow dock", async () => {
    const restore = layout(900, 360);
    try {
      const user = renderShell("engineer");
      const commands = dockButton("Commands");
      const apps = dock().getAllByRole("button");
      const lastApp = apps[apps.length - 2]!;
      lastApp.scrollIntoView = vi.fn();
      act(() => commands.focus());
      await user.keyboard("{ArrowLeft}");
      expect(document.activeElement).toBe(lastApp);
      expect(lastApp.scrollIntoView).toHaveBeenCalledWith({
        block: "nearest",
        inline: "nearest",
      });
    } finally {
      restore();
    }
  });

  it("is flat when the dock scrolls", () => {
    const restore = layout(900, 360);
    try {
      renderShell("engineer");

      expect(new Set(rises())).toEqual(new Set([0]));
    } finally {
      restore();
    }
  });

  it("keeps every icon on the arc after a reorder", async () => {
    const restore = layout(640, 640);
    try {
      const user = renderShell("engineer");
      act(() => dockButton("Projects").focus());
      await user.keyboard("{Alt>}{ArrowRight}{/Alt}");

      // Positions are by slot, so the values are the same curve as before.
      const values = rises();
      expect(values.every((value) => value >= 0 && value <= 4)).toBe(true);
      expect(Math.max(...values)).toBeGreaterThan(3);
    } finally {
      restore();
    }
  });
});

describe("dock light ripple", () => {
  const animate = vi.fn(() => ({ cancel: vi.fn() }));
  beforeEach(() => {
    animate.mockClear();
    Object.defineProperty(Element.prototype, "animate", {
      configurable: true,
      value: animate,
    });
  });
  afterEach(() => {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)
      .animate;
    vi.unstubAllGlobals();
  });

  // Two animations make one pulse: the spread and the fade.
  const pulses = () => animate.mock.calls.length / 2;

  it("fires one 250ms pulse when the pointer arrives on an icon", async () => {
    const user = renderShell("engineer");

    await user.hover(dockButton("Lab"));

    expect(pulses()).toBe(1);
    const options = (animate.mock.calls as unknown[][]).map((c) => c[1]);
    expect(
      options.every((o) => (o as { duration: number }).duration === 250),
    ).toBe(true);
  });

  it("does not repeat while the pointer stays on the same icon", async () => {
    const user = renderShell("engineer");

    await user.hover(dockButton("Lab"));
    await user.pointer({ target: dockButton("Lab") });

    expect(pulses()).toBe(1);
  });

  it("fires again for the next icon, and again after leaving and returning", async () => {
    const user = renderShell("engineer");

    await user.hover(dockButton("Lab"));
    await user.hover(dockButton("Terminal"));
    expect(pulses()).toBe(2);

    await user.unhover(dockButton("Terminal"));
    await user.hover(dockButton("Terminal"));
    expect(pulses()).toBe(3);
  });

  it("fires on keyboard focus", () => {
    renderShell("engineer");

    act(() => dockButton("Lab").focus());

    expect(pulses()).toBe(1);
  });

  it("is skipped when the visitor prefers reduced motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce") || query.includes("min-width: 1024px"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = renderShell("engineer");

    await user.hover(dockButton("Lab"));
    act(() => dockButton("Terminal").focus());

    expect(pulses()).toBe(0);
  });
});

describe("dock notices", () => {
  const post = (
    id: string,
    appIds: string[],
    severity: "info" | "warning" | "important",
  ) =>
    act(() =>
      useObservatoryStore.getState().addNotification({
        id,
        message: id,
        createdAt: Date.now(),
        severity,
        appIds,
      }),
    );
  const marker = (name: string) =>
    dockButton(name)
      .querySelector("[data-notice]")
      ?.getAttribute("data-notice");

  it("marks only the icons a notice names, by severity", () => {
    renderShell("engineer");

    post("a", ["profile"], "info");
    post("b", ["lab"], "warning");
    post("c", ["projects"], "important");

    expect(marker("Profile")).toBe("info");
    expect(marker("Lab")).toBe("warning");
    expect(marker("Projects")).toBe("important");
    expect(marker("Credentials")).toBeUndefined();
  });

  it("says how many notices an icon has", async () => {
    const user = renderShell("engineer");
    post("a", ["projects"], "important");
    post("b", ["projects"], "info");

    await user.hover(dockButton("Projects"));

    expect(
      await screen.findByText(
        /Projects · 2 unread notices, 1 important/,
        {},
        { timeout: 1000 },
      ),
    ).toBeTruthy();
    // The label, and so the accessible name, is unchanged.
    expect(dockButton("Projects").textContent).toBe("Projects");
  });

  it("clears when the app is opened", async () => {
    const user = renderShell("engineer");
    post("a", ["projects"], "warning");
    expect(marker("Projects")).toBe("warning");

    await user.click(dockButton("Projects"));

    await waitFor(() => expect(marker("Projects")).toBeUndefined());
  });

  it("keeps a notice that arrives for an app that is already open", async () => {
    const user = renderShell("engineer");
    await user.click(dockButton("Projects"));
    await waitFor(() =>
      expect(dockButton("Projects").dataset.state).toBe("active"),
    );

    post("a", ["projects"], "warning");

    // The visitor has not seen it yet: it stays until they open the app.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(marker("Projects")).toBe("warning");

    await user.click(dockButton("Projects"));
    await waitFor(() => expect(marker("Projects")).toBeUndefined());
  });

  it("clears when a minimized app is brought back", async () => {
    const user = renderShell("engineer");
    await user.click(dockButton("Projects"));
    act(() => useObservatoryStore.getState().minimizeWindow("projects"));
    post("a", ["projects"], "important");
    expect(marker("Projects")).toBe("important");

    await user.click(dockButton("Projects"));

    await waitFor(() => expect(marker("Projects")).toBeUndefined());
  });

  it("clears when the notification panel marks everything read", () => {
    renderShell("engineer");
    post("a", ["lab"], "warning");

    act(() => useObservatoryStore.getState().markAllNotificationsRead());

    expect(marker("Lab")).toBeUndefined();
  });
});

describe("dock floor reflection", () => {
  it("is decorative and sized from the free space below the dock", () => {
    renderShell("engineer");
    const reflection = Array.from(dockRoot().children).find((el) =>
      el.className.includes("top-full"),
    );

    expect(reflection?.getAttribute("aria-hidden")).toBe("true");
    expect(reflection?.className).toContain("pointer-events-none");
    // Height comes from the shell's token, which stops above the log strip.
    expect(reflection?.className).toContain("h-[var(--dock-reflect)]");
  });
});

describe("restricted Engine Room notice", () => {
  it.each(["Maybe Later", "Dismiss"])(
    "closes with %s and returns focus",
    async (name) => {
      const user = renderShell("recruiter");
      await user.click(dockButton("Engine Room"));

      await user.click(screen.getByRole("button", { name }));

      expect(notice()).toBeNull();
      expect(document.activeElement).toBe(dockButton("Engine Room"));
      expect(useObservatoryStore.getState().mode).toBe("recruiter");
    },
  );

  it("closes on Escape from the keyboard and returns focus", async () => {
    const user = renderShell("recruiter");
    dockButton("Engine Room").focus();
    await user.keyboard("{Enter}");

    await user.keyboard("{Escape}");

    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(dockButton("Engine Room"));
  });

  it("closes on an outside click", async () => {
    const user = renderShell("recruiter");
    await user.click(dockButton("Engine Room"));

    await user.click(document.body);

    expect(notice()).toBeNull();
  });

  it("switches mode, keeps open windows, and keeps focus in the dock", async () => {
    const user = renderShell("recruiter");
    await user.click(dockButton("Projects"));
    await user.click(dockButton("Engine Room"));

    await user.click(screen.getByRole("button", { name: "Switch Mode" }));

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(useObservatoryStore.getState().windows[0]?.isOpen).toBe(true);
    expect(document.activeElement).toBe(dockButton("Engine Room"));
  });
});

describe("dock on a narrow screen", () => {
  it("keeps Commands outside the scrolling app buttons", () => {
    renderShell("engineer");
    const nav = screen.getByRole("navigation", { name: "Applications" });
    const commands = dockButton("Commands");

    expect(nav.contains(commands)).toBe(false);
    expect(dockRoot().contains(commands)).toBe(true);
  });

  it("shows an overflow cue only on the side that has more buttons", () => {
    renderShell("engineer");
    const nav = screen.getByRole("navigation", { name: "Applications" });
    const cue = (side: string) =>
      dockRoot().querySelector(`[data-overflow-cue='${side}']`);
    const size = (width: number, scroll: number, left: number) => {
      Object.defineProperty(nav, "clientWidth", {
        configurable: true,
        value: width,
      });
      Object.defineProperty(nav, "scrollWidth", {
        configurable: true,
        value: scroll,
      });
      nav.scrollLeft = left;
      fireEvent.scroll(nav);
    };

    size(300, 300, 0);
    expect(cue("before")).toBeNull();
    expect(cue("after")).toBeNull();

    size(300, 640, 0);
    expect(cue("after")?.getAttribute("aria-hidden")).toBe("true");
    expect(cue("before")).toBeNull();

    size(300, 640, 340);
    expect(cue("before")).not.toBeNull();
    expect(cue("after")).toBeNull();
  });

  it("reaches Commands with End and leaves it with Home", async () => {
    renderShell("engineer");
    const user = userEvent.setup();
    dockButton("Profile").focus();

    await user.keyboard("{End}");
    expect(document.activeElement).toBe(dockButton("Commands"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(dockButton("Profile"));
  });
});

describe("dock item limit", () => {
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "shows at most ten items in %s mode",
    (mode) => {
      renderShell(mode);
      expect(dock().getAllByRole("button").length).toBeLessThanOrEqual(10);
    },
  );
});
