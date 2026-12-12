// @vitest-environment jsdom
import React, { useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ModalOverlay } from "@/components/shell/modal-overlay";

afterEach(cleanup);

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open it</button>
      <button>outside</button>
      {open ? (
        <ModalOverlay
          title="Confirm"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          <p>Some explanatory text</p>
          <button>first</button>
          <button>last</button>
        </ModalOverlay>
      ) : null}
    </>
  );
}

const dialog = () => screen.queryByRole("dialog", { name: "Confirm" });

describe("ModalOverlay", () => {
  it("moves focus in, and back to the opener on close", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByText("open it");
    opener.focus();
    await user.click(opener);
    expect(document.activeElement).toBe(screen.getByText("first"));

    await user.keyboard("{Escape}");
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("closes on Escape even after the visitor clicked its text", async () => {
    // Clicking text moves focus off the buttons; Escape must still work.
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("open it"));
    await user.click(within(dialog()!).getByText("Some explanatory text"));

    await user.keyboard("{Escape}");
    expect(dialog()).toBeNull();
  });

  it("keeps focus inside the dialog after a click on its text", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("open it"));
    await user.click(within(dialog()!).getByText("Some explanatory text"));
    expect(dialog()!.contains(document.activeElement)).toBe(true);
  });

  it("keeps Tab inside, wrapping at both ends", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("open it"));

    await user.tab(); // first -> last
    expect(document.activeElement).toBe(screen.getByText("last"));
    await user.tab(); // past the end
    expect(document.activeElement).toBe(screen.getByText("first"));
    await user.tab({ shift: true }); // before the start
    expect(document.activeElement).toBe(screen.getByText("last"));
  });

  describe("when the dialog itself has focus (after a click on its text)", () => {
    async function focusDialogByClickingText() {
      const user = userEvent.setup();
      render(<Harness />);
      await user.click(screen.getByText("open it"));
      await user.click(within(dialog()!).getByText("Some explanatory text"));
      expect(document.activeElement).toBe(dialog());
      return user;
    }

    it("Tab enters at the first control", async () => {
      const user = await focusDialogByClickingText();
      await user.tab();
      expect(document.activeElement).toBe(screen.getByText("first"));
    });

    it("Shift+Tab enters at the last control instead of leaving the dialog", async () => {
      const user = await focusDialogByClickingText();
      await user.tab({ shift: true });
      expect(document.activeElement).toBe(screen.getByText("last"));
    });

    it("keeps focus inside however many times Tab is pressed from there", async () => {
      const user = await focusDialogByClickingText();
      for (let i = 0; i < 6; i++) {
        await user.tab({ shift: i % 2 === 0 });
        expect(dialog()!.contains(document.activeElement)).toBe(true);
        // Click the text again to put focus back on the dialog itself.
        await user.click(within(dialog()!).getByText("Some explanatory text"));
      }
    });
  });

  it("pulls focus back in if it has strayed outside", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("open it"));
    act(() => screen.getByText("outside").focus());

    await user.tab();
    expect(dialog()!.contains(document.activeElement)).toBe(true);
  });

  it("closes on a backdrop press but not on a press inside", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Harness onClose={onClose} />);
    await user.click(screen.getByText("open it"));

    await user.click(screen.getByText("first"));
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      dialog()!.parentElement!.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true }),
      );
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
