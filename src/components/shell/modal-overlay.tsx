"use client";

import React, { useEffect, useId, useRef, type PropsWithChildren } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A small modal: focus moves in, Tab stays in, Escape or the backdrop closes
 * it, and focus returns to whatever had it. Portalled to the body so a
 * blurred ancestor (the status bar) cannot trap its fixed positioning.
 */
export function ModalOverlay({
  title,
  onClose,
  children,
}: PropsWithChildren<{ title: string; onClose: () => void }>) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    (
      dialog?.querySelector<HTMLElement>("[data-autofocus]") ??
      dialog?.querySelector<HTMLElement>(FOCUSABLE)
    )?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [
      ...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []),
    ];
    // The dialog itself has focus (the visitor clicked its text). Tab and
    // Shift+Tab enter at the matching end, so neither can leave the dialog.
    if (document.activeElement === ref.current) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0])?.focus();
      return;
    }
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0])?.focus();
  };

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        // Focusable itself, so a click on its text lands focus here rather
        // than on the page behind, and Escape and Tab keep working.
        tabIndex={-1}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border border-white/10 bg-observatory-elevated p-5 text-center font-sans text-sm text-observatory-ink shadow-2xl outline-none"
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className="mb-3 text-base font-medium">
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
