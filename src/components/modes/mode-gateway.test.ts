import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ModeSelector } from "@/components/modes/mode-selector";
import { useObservatoryStore } from "@/state/use-observatory-store";
import {
  GATEWAY_ORDER,
  getNextGatewayMode,
  getNextMode,
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
} from "@/components/modes/mode-gateway";

describe("Observatory gateway mode model", () => {
  it("keeps the approved perspective order", () => {
    expect(MODE_ORDER).toEqual(["recruiter", "explorer", "engineer"]);
  });

  it("lays the gateway out Explorer, Recruiter, Engineer with Recruiter centred", () => {
    expect(GATEWAY_ORDER).toEqual(["explorer", "recruiter", "engineer"]);
    expect(GATEWAY_ORDER.indexOf("recruiter")).toBe(1);
  });

  it("wraps gateway keyboard navigation in visual order", () => {
    expect(getNextGatewayMode("explorer", 1)).toBe("recruiter");
    expect(getNextGatewayMode("recruiter", 1)).toBe("engineer");
    expect(getNextGatewayMode("engineer", 1)).toBe("explorer");
    expect(getNextGatewayMode("explorer", -1)).toBe("engineer");
  });

  it("provides distinct card and contextual copy for every perspective", () => {
    for (const mode of MODE_ORDER) {
      const content = MODE_GATEWAY_CONTENT[mode];

      expect(content.description).toBeTruthy();
      expect(content.contextLabel).toContain("/");
      expect(content.contextDescription).toBeTruthy();
    }
  });

  it("wraps keyboard navigation around the perspective group", () => {
    expect(getNextMode("recruiter", 1)).toBe("explorer");
    expect(getNextMode("explorer", 1)).toBe("engineer");
    expect(getNextMode("engineer", 1)).toBe("recruiter");
    expect(getNextMode("recruiter", -1)).toBe("engineer");
  });
});

describe("ModeSelector rendered gateway", () => {
  it("renders Recruiter as the default selection without activating a mode", () => {
    useObservatoryStore.getState().clearMode();
    const markup = renderToStaticMarkup(createElement(ModeSelector));

    expect(markup).toContain('role="radiogroup"');
    expect(markup).toContain('aria-checked="true"');
    expect(markup).toContain("Recruiter / Evaluation Lens");
    expect(markup).toContain("Enter Recruiter");
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("renders all three perspective descriptions and radio states", () => {
    const markup = renderToStaticMarkup(createElement(ModeSelector));

    expect(markup).toContain("Evaluate flagship projects");
    expect(markup).toContain("Discover experiments");
    expect(markup).toContain("Inspect architecture");
    expect(markup).toContain('aria-checked="false"');
    expect(markup.match(/Recommended/g)).toHaveLength(1);
    expect(markup.indexOf('data-mode="explorer"')).toBeLessThan(
      markup.indexOf('data-mode="recruiter"'),
    );
    expect(markup.indexOf('data-mode="recruiter"')).toBeLessThan(
      markup.indexOf('data-mode="engineer"'),
    );
    expect(markup).toContain("Selected");
    expect(markup).toContain("You can switch perspective any time");
    expect(markup).toContain('data-connector="true"');
  });
});
