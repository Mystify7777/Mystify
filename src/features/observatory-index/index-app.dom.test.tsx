// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IndexApp } from "@/features/observatory-index/index-app";
import { getWorld } from "@/features/observatory-index/world";

afterEach(cleanup);

const node = (id: string) =>
  document.querySelector<HTMLElement>(`[data-index-node="${id}"]`)!;

describe("IndexApp", () => {
  it("draws every node and holds technology lines back until selection", () => {
    render(<IndexApp />);
    expect(document.querySelectorAll("[data-index-node]")).toHaveLength(
      getWorld().nodes.length,
    );
    const technology = () =>
      document.querySelectorAll('[data-index-line="technology"]').length;
    expect(technology()).toBe(0);
    fireEvent.click(node("project:halotask"));
    expect(technology()).toBeGreaterThan(0);
  });

  it("explains a selection's links and reports it", () => {
    const navigate = vi.fn();
    render(<IndexApp navigate={navigate} />);
    fireEvent.click(node("project:aquaveda-v1"));
    expect(navigate).toHaveBeenCalledWith({ view: "project:aquaveda-v1" });
    expect(screen.getAllByText(/Recorded version link/)).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Open full project" }),
    ).toBeTruthy();
  });
});
