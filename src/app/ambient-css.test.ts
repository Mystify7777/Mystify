import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

/** The text of the first block whose header matches, braces balanced. */
const block = (header: RegExp, from = 0) => {
  const match = header.exec(css.slice(from));
  if (!match) return null;
  const open = from + match.index + match[0].length - 1;
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  return null;
};

describe("ambient motion stylesheet contract", () => {
  it("animates only opacity and transform", () => {
    const keyframes = block(/@keyframes ambient-breathe\s*\{/)!;
    const properties = [...keyframes.matchAll(/([a-z-]+)\s*:/g)].map(
      (m) => m[1],
    );
    expect(new Set(properties)).toEqual(new Set(["opacity"]));
    const drift = block(
      /\.ambient-geometry\[data-drift="true"\]\[data-idle="true"\] \.ambient-drift\s*\{/,
    )!;
    expect(drift).toMatch(/transition:\s*transform/);
  });

  it("is switched off by the system reduced-motion setting", () => {
    const reduced = block(
      /@media \(prefers-reduced-motion: reduce\)\s*\{/,
      css.indexOf(".ambient-geometry"),
    )!;
    expect(reduced).toMatch(/\.ambient-breathe\s*\{[^}]*animation:\s*none/);
    expect(reduced).toMatch(/\.ambient-drift[^{]*\{[^}]*transition:\s*none/);
    expect(reduced).toMatch(/transform:\s*none/);
  });

  it("is switched off by the app's own reduced-motion choice too", () => {
    expect(css).toMatch(
      /html\[data-motion="reduced"\] \.ambient-breathe\s*\{[^}]*animation:\s*none/,
    );
    expect(css).toMatch(
      /html\[data-motion="reduced"\] \.ambient-drift[^{]*\{[^}]*transition:\s*none/,
    );
  });

  it("simplifies on phones: fewer lines, no drift", () => {
    const phone = block(
      /@media \(max-width: 640px\)\s*\{(?=\s*\.ambient-breathe)/,
    )!;
    expect(phone).toMatch(/\[data-layer="3"\]\s*\{[^}]*display:\s*none/);
    expect(phone).toMatch(
      /data-drift="true"\]\[data-idle="true"\] \.ambient-drift\s*\{[^}]*transform:\s*none/,
    );
  });

  it("pauses breathing in a hidden tab, and never takes pointer input", () => {
    expect(css).toMatch(
      /data-paused="true"\] \.ambient-breathe\s*\{[^}]*animation-play-state:\s*paused/,
    );
    expect(block(/\.ambient-geometry\s*\{/)).toMatch(/pointer-events:\s*none/);
  });

  it("keeps the drift to two or three pixels", () => {
    const drift = block(
      /\.ambient-geometry\[data-drift="true"\]\[data-idle="true"\] \.ambient-drift\s*\{/,
    )!;
    const [x, y] = [...drift.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((m) =>
      Math.abs(Number(m[1])),
    );
    expect(Math.max(x, y)).toBeLessThanOrEqual(3);
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(2);
  });

  describe("per-mode intensity", () => {
    const vars = (mode: string) => {
      const body = block(
        new RegExp(`\\.ambient-geometry\\[data-mode="${mode}"\\]\\s*\\{`),
      )!;
      const read = (name: string) =>
        Number(new RegExp(`--ambient-${name}:\\s*([\\d.]+)`).exec(body)![1]);
      return {
        line: read("line"),
        node: read("node"),
        trough: read("trough"),
        pace: read("pace"),
        color: /--ambient-color:\s*var\(--observatory-(\w+)\)/.exec(body)![1],
      };
    };
    const [recruiter, engineer, explorer] = [
      vars("recruiter"),
      vars("engineer"),
      vars("explorer"),
    ];

    it("is quietest in Recruiter, then Engineer, then Explorer", () => {
      expect(recruiter.line).toBeLessThan(engineer.line);
      expect(engineer.line).toBeLessThan(explorer.line);
      expect(recruiter.node).toBeLessThan(engineer.node);
      expect(engineer.node).toBeLessThan(explorer.node);
    });

    it("swings least in Recruiter and breathes slowest there", () => {
      // A higher trough is a smaller swing; a higher pace is a slower cycle.
      expect(recruiter.trough).toBeGreaterThan(engineer.trough);
      expect(engineer.trough).toBeGreaterThan(explorer.trough);
      expect(recruiter.pace).toBeGreaterThan(engineer.pace);
      expect(engineer.pace).toBeGreaterThan(explorer.pace);
    });

    it("keeps Explorer at the intensity it shipped with", () => {
      expect(explorer).toMatchObject({
        line: 0.2,
        node: 0.28,
        trough: 0.35,
        pace: 1,
      });
    });

    it("gives each mode its own accent", () => {
      expect([recruiter.color, engineer.color, explorer.color]).toEqual([
        "amber",
        "cyan",
        "violet",
      ]);
    });

    it("keeps even the strongest mode's lines faint", () => {
      expect(explorer.line).toBeLessThanOrEqual(0.2);
    });
  });

  it("lets only a field marked as drifting move, never by idle alone", () => {
    expect(css).not.toMatch(/\.ambient-geometry\[data-idle="true"\]/);
    expect(css).toMatch(
      /\.ambient-geometry\[data-drift="true"\]\[data-idle="true"\] \.ambient-drift/,
    );
  });
});
