// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { StageStory } from "./stage-story";

afterEach(cleanup);

const chapters = ["One", "Two", "Three"].map((name) => ({
  id: name,
  navLabel: name,
  content: <button type="button">Open {name}</button>,
}));

describe("StageStory", () => {
  it("puts one chapter on stage and takes the rest out of reach", () => {
    render(<StageStory label="Story" chapters={chapters} height="400px" />);
    const layers = Array.from(document.querySelectorAll("[data-chapter]"));
    expect(layers.map((layer) => layer.getAttribute("data-phase"))).toEqual([
      "on",
      "next",
      "next",
    ]);
    expect(layers.map((layer) => layer.hasAttribute("inert"))).toEqual([
      false,
      true,
      true,
    ]);
    expect(screen.getByRole("button", { name: "Next: Two" })).toBeTruthy();
  });
});
