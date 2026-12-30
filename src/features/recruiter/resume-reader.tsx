"use client";
import React, { useState, useEffect } from "react";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useSheetHistory } from "@/components/shell/use-sheet-history";

export function ResumeReader({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(18);
  const [content, setContent] = useState<string | null>(null);
  const close = useSheetHistory(
    "resume",
    open,
    () => setOpen(false),
    () => setOpen(true),
  );
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch("/resume.txt", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.text();
      })
      .then(setContent)
      .catch(() => {
        if (!controller.signal.aborted)
          setContent(
            "Could not load the résumé. Try the plain text link below.",
          );
      });
    return () => controller.abort();
  }, [open]);
  return (
    <>
      <a
        href="/resume.txt"
        className={className}
        onClick={(e) => {
          if (e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)
            return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        Text résumé
      </a>
      {open && (
        <ModalOverlay title="Text résumé" sheet onClose={() => close()}>
          <div className="sticky -top-5 z-10 flex flex-wrap items-center justify-between gap-1 bg-observatory-elevated py-2">
            <button
              aria-label="Decrease text size"
              className="size-11 rounded-lg border border-white/20 disabled:opacity-40"
              disabled={size <= 16}
              onClick={() => setSize(size - 2)}
            >
              A−
            </button>
            <output>{size}px</output>
            <button
              aria-label="Increase text size"
              className="size-11 rounded-lg border border-white/20 disabled:opacity-40"
              disabled={size >= 36}
              onClick={() => setSize(size + 2)}
            >
              A+
            </button>
            <button
              className="min-h-11 px-2 text-observatory-amber"
              onClick={() => close()}
            >
              Close
            </button>
          </div>
          <article
            aria-label="Résumé content"
            className="whitespace-pre-wrap text-left leading-relaxed [overflow-wrap:anywhere]"
            style={{ fontSize: size / 16 + "rem" }}
          >
            {content ?? "Loading résumé…"}
          </article>
          <a href="/resume.txt" className="inline-block py-4 underline">
            Open plain text
          </a>
        </ModalOverlay>
      )}
    </>
  );
}
