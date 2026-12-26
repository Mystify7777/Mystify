// @vitest-environment jsdom
import React from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  SIGNATURE_REELS,
  SignatureNumber,
} from "@/features/observatory-boot/signature-number";

afterEach(cleanup);

describe("signature number", () => {
  it("comes to rest on 7777", () => {
    const { container } = render(
      <svg>
        <SignatureNumber rolling reducedMotion />
      </svg>,
    );
    // The digit at offset zero is the one in the window when a reel stops.
    const resting = SIGNATURE_REELS.map((reel, position) => {
      const paths = container.querySelectorAll(
        `[data-reel="${position}"] path`,
      );
      const index = Array.from(paths).findIndex(
        (path) => path.getAttribute("transform") === "translate(0 0)",
      );
      return reel[index];
    });

    expect(resting.join("")).toBe("7777");
  });
});
