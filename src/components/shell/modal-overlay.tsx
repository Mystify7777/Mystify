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
  sheet = false,
}: PropsWithChildren<{ title: string; onClose: () => void; sheet?: boolean }>) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    (
      dialog?.querySelector<HTMLElement>("[data-autofocus]") ??
      dialog?.querySelector<HTMLElement>(FOCUSABLE)
    )?.focus();
    return () => queueMicrotask(() => opener?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const main = document.querySelector<HTMLElement>("main");
    const previouslyInert = main?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    if (main) main.inert = true;
    document.body.style.overflow = "hidden";
    return () => {
      if (main) main.inert = previouslyInert;
      document.body.style.overflow = previousOverflow;
    };
  }, [sheet]);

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
      className={`fixed inset-0 z-[1300] flex bg-black/60 ${sheet ? "items-end justify-center p-0" : "items-center justify-center p-4"}`}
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
        className={`${sheet ? "max-h-[calc(100dvh-env(safe-area-inset-top,0px))] rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom,0px))]" : "max-h-full rounded-xl"} w-full max-w-md overflow-y-auto border border-white/10 bg-observatory-elevated p-5 text-center font-sans text-sm text-observatory-ink shadow-2xl outline-none`}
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
