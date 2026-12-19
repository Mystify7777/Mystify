import { describe, expect, it } from "vitest";
import { edgeAt } from "@/components/shell/chrome-reveal";
import {
  chromeAutoHides,
  type ChromeInput,
} from "@/components/shell/chrome-visibility";

const base: ChromeInput = {
  preference: "pinned",
  filling: 0,
  windowShown: true,
  eligible: true,
};

describe("chromeAutoHides", () => {
  it("stays put by default", () => {
    expect(chromeAutoHides(base)).toBe(false);
  });

  it("hides for the standing choice while a window is showing", () => {
    expect(chromeAutoHides({ ...base, preference: "autohide" })).toBe(true);
  });

  it("hides for a maximized window with no standing choice", () => {
    expect(chromeAutoHides({ ...base, filling: 1 })).toBe(true);
  });

  it("never hides an empty desktop, where the dock is the way in", () => {
    expect(
      chromeAutoHides({ ...base, preference: "autohide", windowShown: false }),
    ).toBe(false);
    expect(chromeAutoHides({ ...base, filling: 1, windowShown: false })).toBe(
      false,
    );
  });

  it("never hides where nothing can bring it back", () => {
    expect(
      chromeAutoHides({ ...base, preference: "autohide", eligible: false }),
    ).toBe(false);
    expect(chromeAutoHides({ ...base, filling: 2, eligible: false })).toBe(
      false,
    );
  });
});

describe("edgeAt", () => {
  it("names the edge a pointer is resting at", () => {
    expect(edgeAt(0, 800)).toBe("top");
    expect(edgeAt(5, 800)).toBe("top");
    expect(edgeAt(799, 800)).toBe("bottom");
    expect(edgeAt(795, 800)).toBe("bottom");
  });

  it("names none anywhere else", () => {
    expect(edgeAt(6, 800)).toBeNull();
    expect(edgeAt(400, 800)).toBeNull();
    expect(edgeAt(794, 800)).toBeNull();
  });
});
