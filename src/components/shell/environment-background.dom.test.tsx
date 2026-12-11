// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EnvironmentBackground } from "./environment-background";

afterEach(cleanup);

describe("EnvironmentBackground", () => {
  it.each([null, "recruiter", "explorer", "engineer"] as const)(
    "has its own image for %s",
    (mode) => {
      const name = mode ?? "gateway";
      const { container } = render(<EnvironmentBackground mode={mode} />);
      expect(
        container.firstElementChild?.getAttribute("data-environment"),
      ).toBe(name);
      expect(readFileSync("src/app/globals.css", "utf8")).toContain(
        `/images/backgrounds/${name}.webp`,
      );
    },
  );
});
