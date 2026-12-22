// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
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

// Colours come from the stylesheet and the classes actually rendered, not from
// numbers copied here, so a changed token or class changes what is checked.
type Rgb = [number, number, number];
const css = fs.readFileSync(
  path.resolve(__dirname, "../../app/globals.css"),
  "utf8",
);
const token = (name: string): Rgb => {
  const hex = new RegExp(`--observatory-${name}:\\s*#([0-9a-f]{6})`, "i").exec(
    css,
  )?.[1];
  if (!hex) throw new Error(`No --observatory-${name} token in globals.css`);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
};
const WHITE: Rgb = [255, 255, 255];
const over = (top: Rgb, alpha: number, bottom: Rgb): Rgb =>
  top.map((channel, i) => alpha * channel + (1 - alpha) * bottom[i]) as Rgb;
const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** A text colour as rendered: `text-observatory-x[/n]`, thinned by `opacity-n`. */
const textColour = (element: Element, background: Rgb): Rgb => {
  const classes = [...element.classList];
  const text = classes
    .map((name) => /^text-observatory-([a-z]+)(?:\/(\d+))?$/.exec(name))
    .find(Boolean);
  if (!text) throw new Error(`No text colour class on <${element.tagName}>`);
  const opacity = classes
    .map((name) => /^opacity-(\d+)$/.exec(name))
    .find(Boolean);
  const alpha =
    (text[2] ? Number(text[2]) / 100 : 1) *
    (opacity ? Number(opacity[1]) / 100 : 1);
  return over(token(text[1]), alpha, background);
};
/** A background class such as `bg-observatory-panel` or `bg-white/10`. */
const backgroundOf = (element: Element, under: Rgb): Rgb | null => {
  for (const name of element.classList) {
    const solid = /^bg-observatory-([a-z]+)$/.exec(name);
    if (solid) return token(solid[1]);
    const white = /^bg-white\/(\d+)$/.exec(name);
    if (white) return over(WHITE, Number(white[1]) / 100, under);
  }
  return null;
};

const AA = 4.5;
const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const start = (mode: ObservatoryMode) => {
  window.localStorage.setItem("observatory.mode", mode);
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
  render(<ObservatoryShell />);
  return userEvent.setup();
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("shell label contrast (WCAG AA, 4.5:1)", () => {
  it.each(MODES)("the version on the status strip, in %s", (mode) => {
    start(mode);
    const label = document.querySelector('[title="Portfolio version"]')!;
    const strip = document.querySelector(
      'footer[aria-label="Session status"]',
    )!;
    const background = backgroundOf(strip, token("surface"))!;

    expect(label.textContent).toMatch(/^v\d/);
    expect(contrast(textColour(label, background), background)).toBeGreaterThan(
      AA,
    );
  });

  it.each(MODES)(
    "the current marker in Switch perspective, in %s, in each button state",
    async (mode) => {
      const user = start(mode);
      await user.click(
        screen.getByRole("button", { name: /Switch perspective/ }),
      );
      const dialog = screen.getByRole("dialog", { name: "Switch perspective" });
      const marker = [...dialog.querySelectorAll("span")].find(
        (span) => span.textContent?.trim() === "current",
      )!;
      const button = marker.closest("button")!;
      const panel = backgroundOf(dialog, token("surface"))!;

      // Selected (the state it opens in), hovered, and plain.
      const states = [
        backgroundOf(button, panel) ?? panel,
        over(WHITE, 0.05, panel),
        panel,
      ];
      expect(button.className).toContain("bg-white/10");
      for (const background of states) {
        expect(
          contrast(textColour(marker, background), background),
        ).toBeGreaterThan(AA);
      }
    },
  );
});
