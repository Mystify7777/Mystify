// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShellContextMenu } from "./context-menu";
import { BACKGROUNDS } from "./context-menu-model";
import { EnvironmentBackground } from "./environment-background";
import { OPEN_MODE_SWITCH_EVENT } from "./mode-switch";
import {
  INTRO_SEEN_KEY,
  markIntroSeen,
} from "@/features/observatory-boot/boot-state";
import { returnToEntry } from "./return-to-entry";
import { useObservatoryStore } from "@/state/use-observatory-store";

vi.mock("./return-to-entry", () => ({ returnToEntry: vi.fn() }));

function setup(
  props: Partial<React.ComponentProps<typeof ShellContextMenu>> = {},
) {
  const onOpenPalette = vi.fn();
  const reload = vi.fn();
  render(
    <>
      <p data-testid="empty">desktop</p>
      <input aria-label="field" />
      <a href="/x">link</a>
      <ShellContextMenu
        mode="engineer"
        onOpenPalette={onOpenPalette}
        reload={reload}
        {...props}
      />
    </>,
  );
  return { onOpenPalette, reload };
}

// jsdom has no PointerEvent, so give a plain event the touch fields we read.
function touch(
  target: Element,
  type: "pointerdown" | "pointermove" | "pointerup",
  x = 30,
  y = 30,
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, {
    pointerType: "touch",
    isPrimary: true,
    clientX: x,
    clientY: y,
  });
  act(() => {
    target.dispatchEvent(event);
  });
}

const openMenu = () =>
  fireEvent.contextMenu(screen.getByTestId("empty"), {
    clientX: 40,
    clientY: 40,
  });

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useObservatoryStore.setState({ notifications: [] });
});
afterEach(cleanup);

describe("opening", () => {
  it("replaces the browser menu on empty desktop", () => {
    setup();
    const event = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: 40,
      clientY: 40,
    });
    act(() => {
      screen.getByTestId("empty").dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(
      screen.getByRole("menu", { name: "Observatory options" }),
    ).toBeTruthy();
  });

  it("leaves text fields and links with the browser menu", () => {
    setup();
    for (const target of [
      screen.getByLabelText("field"),
      screen.getByText("link"),
    ]) {
      const event = new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: 5,
        clientY: 5,
      });
      target.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("leaves selected text with the browser menu so Copy works", () => {
    setup();
    const range = document.createRange();
    range.selectNodeContents(screen.getByTestId("empty"));
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    openMenu();
    expect(screen.queryByRole("menu")).toBeNull();
    window.getSelection()?.removeAllRanges();
  });

  it("does not take a right-click another handler already claimed", () => {
    setup();
    document.body.addEventListener("contextmenu", (e) => e.preventDefault(), {
      once: true,
    });
    openMenu();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens from the keyboard and moves focus into the menu", () => {
    setup();
    screen.getByLabelText("field").focus();
    // The context-menu key reports no pointer position.
    fireEvent.contextMenu(document.body, { clientX: 0, clientY: 0 });
    // Focus was on the field, but body was the target: still opens.
    expect(document.activeElement?.getAttribute("role")).toBe("menuitem");
  });

  it("opens on a long press", () => {
    vi.useFakeTimers();
    try {
      setup();
      touch(screen.getByTestId("empty"), "pointerdown");
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(screen.getByRole("menu")).toBeTruthy();
      // The click that ends the press is swallowed, then the guard expires.
      act(() => {
        vi.advanceTimersByTime(800);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not open when the finger moves or lifts early", () => {
    vi.useFakeTimers();
    try {
      setup();
      const target = screen.getByTestId("empty");
      touch(target, "pointerdown");
      touch(target, "pointermove", 80, 30);
      vi.advanceTimersByTime(600);
      expect(screen.queryByRole("menu")).toBeNull();

      touch(target, "pointerdown");
      touch(target, "pointerup");
      vi.advanceTimersByTime(600);
      expect(screen.queryByRole("menu")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("keyboard", () => {
  it("moves with arrows, wraps, and Escape closes and returns focus", () => {
    setup();
    const field = screen.getByLabelText("field");
    field.focus();
    fireEvent.contextMenu(document.body, { clientX: 0, clientY: 0 });
    const items = [
      ...document.querySelectorAll<HTMLElement>("[role^=menuitem]"),
    ];
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[items.length - 1]);
    fireEvent.keyDown(window, { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(field);
  });
});

describe("actions", () => {
  it("refreshes", () => {
    const { reload } = setup();
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(reload).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens the palette and the mode switcher", () => {
    const { onOpenPalette } = setup();
    const opened = vi.fn();
    window.addEventListener(OPEN_MODE_SWITCH_EVENT, opened);
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /Command palette/ }));
    expect(onOpenPalette).toHaveBeenCalledOnce();
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Switch mode" }));
    expect(opened).toHaveBeenCalledOnce();
    window.removeEventListener(OPEN_MODE_SWITCH_EVENT, opened);
  });

  it("offers no mode switch on the gateway", () => {
    setup({ mode: null });
    openMenu();
    expect(screen.queryByRole("menuitem", { name: "Switch mode" })).toBeNull();
  });

  it.each([null, "recruiter", "explorer", "engineer"] as const)(
    "changes the visible background without repeating it for mode %s",
    (mode) => {
      setup({ mode });
      const { container } = render(<EnvironmentBackground mode={mode} />);
      const backdrop =
        container.querySelector<HTMLElement>(".observatory-env")!;
      const images = BACKGROUNDS[mode ?? "gateway"].map(
        (url) => `url("${url}")`,
      );
      let current = images[0];
      for (let i = 0; i < 2; i++) {
        openMenu();
        fireEvent.click(
          screen.getByRole("menuitem", { name: "Change background" }),
        );
        expect(screen.queryByRole("menu")).toBeNull();
        const next = backdrop.style.getPropertyValue("--env-image");
        expect(images).toContain(next);
        expect(next).not.toBe(current);
        current = next;
      }
    },
  );

  it("links to source and the new-issue page", () => {
    setup();
    openMenu();
    expect(
      screen
        .getByRole("menuitem", { name: /View source/ })
        .getAttribute("href"),
    ).toContain("/blob/master/");
    expect(
      screen
        .getByRole("menuitem", { name: /Report an issue/ })
        .getAttribute("href"),
    ).toBe("https://github.com/Mystify7777/Mystify/issues/new");
  });

  it("toggles reduced motion and remembers it", () => {
    setup();
    openMenu();
    const item = screen.getByRole("menuitemcheckbox", {
      name: /Reduce motion/,
    });
    expect(item.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(item);
    expect(window.localStorage.getItem("observatory.motion")).toBe("reduced");
    expect(document.documentElement.dataset.motion).toBe("reduced");
    openMenu();
    expect(
      screen
        .getByRole("menuitemcheckbox", { name: /Reduce motion/ })
        .getAttribute("aria-checked"),
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Reduce motion/ }),
    );
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });

  it("reset animations clears only the intro flags", () => {
    setup();
    markIntroSeen(INTRO_SEEN_KEY);
    window.localStorage.setItem("observatory.mode", "engineer");
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Reset animations" }));
    expect(window.localStorage.getItem(INTRO_SEEN_KEY)).toBeNull();
    expect(window.localStorage.getItem("observatory.mode")).toBe("engineer");
    expect(useObservatoryStore.getState().notifications).toHaveLength(1);
  });
});

describe("hard reset", () => {
  it("asks first, and Cancel changes nothing", () => {
    const { reload } = setup();
    window.localStorage.setItem("observatory.mode", "engineer");
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /Hard reset/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Cancel");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.localStorage.getItem("observatory.mode")).toBe("engineer");
    expect(reload).not.toHaveBeenCalled();
    expect(returnToEntry).not.toHaveBeenCalled();
  });

  it("runs the one Reset Observatory path once confirmed", () => {
    const { reload } = setup();
    window.localStorage.setItem("observatory.mode", "engineer");
    window.localStorage.setItem("mystify-observatory:visits", "7");
    window.localStorage.setItem("unrelated", "keep");
    // Looks like ours but is not on the visitor list: the reset never sweeps a prefix.
    window.localStorage.setItem("observatory.not-a-visitor-key", "keep");
    openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /Hard reset/ }));
    fireEvent.click(screen.getByRole("button", { name: "Reset everything" }));
    expect(window.localStorage.getItem("observatory.not-a-visitor-key")).toBe(
      "keep",
    );
    expect(window.localStorage.getItem("observatory.mode")).toBeNull();
    expect(
      window.localStorage.getItem("mystify-observatory:visits"),
    ).toBeNull();
    expect(window.localStorage.getItem("unrelated")).toBe("keep");
    expect(returnToEntry).toHaveBeenCalledOnce();
    expect(reload).not.toHaveBeenCalled();
  });
});
