import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  STATUS_BAR_TIME_PLACEHOLDER,
  StatusBar,
} from "@/components/shell/status-bar";

describe("StatusBar", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a placeholder, not the current time, on the first render", () => {
    const markup = renderToStaticMarkup(<StatusBar />);

    expect(markup).toContain(STATUS_BAR_TIME_PLACEHOLDER);
    expect(markup).not.toMatch(/\d{2}:\d{2}:\d{2}/);
  });

  it("produces identical markup regardless of when it renders", () => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date("2026-12-06T08:22:10Z"));
    const first = renderToStaticMarkup(<StatusBar />);

    vi.setSystemTime(new Date("2026-12-06T21:59:59Z"));
    const second = renderToStaticMarkup(<StatusBar />);

    expect(second).toBe(first);
  });
});
