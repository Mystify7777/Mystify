// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cybershieldTrustscanMap } from "./content/cybershield-trustscan";
import { ModuleMapView } from "./module-map-view";

afterEach(cleanup);

const graph = () =>
  document.querySelector<HTMLElement>("[data-module-map-graph]")!;
const node = (id: string) =>
  graph().querySelector<HTMLElement>(`[data-module="${id}"]`)!;
const line = (from: string, to: string) =>
  graph().querySelector(`[data-link="${from}>${to}"]`)!;
const panel = () => document.querySelector("[data-module-map-panel]")!;

describe("ModuleMapView", () => {
  it("puts every module on the map and says how the links were read", () => {
    render(<ModuleMapView map={cybershieldTrustscanMap} />);
    expect(graph().querySelectorAll("[data-module]")).toHaveLength(14);
    expect(graph().querySelectorAll("[data-link]")).toHaveLength(23);
    expect(screen.getByLabelText("Module map").textContent).toMatch(
      /14 files of the TrustScan service.*23 links, each a reference read from the code at a599a1a/,
    );
    expect(screen.getByLabelText("Module map").textContent).toMatch(
      /Most used: networkUtils\.js, used by 6/,
    );
  });

  it("describes a module on hover and on focus, and marks what it uses and what uses it", async () => {
    const user = userEvent.setup();
    render(<ModuleMapView map={cybershieldTrustscanMap} />);

    await user.hover(node("scoringService"));
    expect(panel().textContent).toContain("applies the confidence cap");
    expect(panel().textContent).toContain(
      "Uses constants.js. Used by reportBuilder.js.",
    );
    expect(
      line("scoringService", "constants").getAttribute("data-direction"),
    ).toBe("uses");
    expect(
      line("reportBuilder", "scoringService").getAttribute("data-direction"),
    ).toBe("used-by");
    expect(
      line("sslSignal", "urlUtils").getAttribute("data-direction"),
    ).toBeNull();

    await user.unhover(node("scoringService"));
    expect(panel().textContent).toContain("Point at or focus a module");

    // Keyboard: focus shows the same thing, starting at the left of the map.
    await user.tab();
    const first = document.activeElement as HTMLElement;
    expect(first.getAttribute("data-module")).toBe("trustScanWorker");
    expect(panel().textContent).toContain("Claims queued scan jobs");
  });

  it("asks before leaving, and opens the file at the pinned revision only on yes", async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<ModuleMapView map={cybershieldTrustscanMap} />);

    await user.click(node("reportBuilder"));
    const dialog = screen.getByRole("dialog", { name: "Open on GitHub?" });
    expect(dialog.textContent).toContain(
      "server/src/services/trustscan/reportBuilder.js",
    );
    expect(open).not.toHaveBeenCalled();

    // Cancel is where focus lands, and it leaves nothing opened.
    expect(document.activeElement?.textContent).toBe("Cancel");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(open).not.toHaveBeenCalled();

    await user.click(node("reportBuilder"));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(open).not.toHaveBeenCalled();

    await user.click(node("reportBuilder"));
    await user.click(screen.getByRole("button", { name: "Open on GitHub" }));
    expect(open).toHaveBeenCalledWith(
      expect.stringMatching(
        /^https:\/\/github\.com\/Mystify7777\/CyberShield\/blob\/a599a1a6a23c44d79f9d258b90e2ec5f312169c3\/server\/src\/services\/trustscan\/reportBuilder\.js$/,
      ),
      "_blank",
      "noopener,noreferrer",
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    open.mockRestore();
  });

  it("gives small screens a list with the same descriptions and the same confirmation", async () => {
    const user = userEvent.setup();
    render(<ModuleMapView map={cybershieldTrustscanMap} />);
    const list = document.querySelector<HTMLElement>("[data-module-list]")!;
    expect(within(list).getAllByRole("listitem")).toHaveLength(14);
    expect(list.textContent).toContain(
      "Uses networkUtils.js, rdapService.js, urlUtils.js.",
    );
    await user.click(
      within(list).getByRole("button", { name: "headerSignal.js" }),
    );
    expect(screen.getByRole("dialog").textContent).toContain(
      "browser security headers",
    );
  });
});
