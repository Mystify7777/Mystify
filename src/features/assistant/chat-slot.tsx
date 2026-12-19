"use client";

import { useId } from "react";

/**
 * The reserved place for a live chat. It is not connected: nothing is sent
 * anywhere, and the controls are disabled so they cannot look like they work.
 *
 * To connect a chat later, replace this component's body and keep its
 * placement. That needs a server route and a model key, which the project does
 * not have yet (the brief adds no backend without a real requirement), so it is
 * a product decision to make first, not something to wire up here.
 */
export function ChatSlot() {
  const headingId = useId();
  const noteId = useId();
  return (
    <section
      aria-labelledby={headingId}
      data-assistant-chat="not-connected"
      className="rounded-xl border border-dashed border-white/15 p-3"
    >
      <h3
        id={headingId}
        className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted"
      >
        Live chat
      </h3>
      <p id={noteId} className="mt-2 text-xs leading-5 text-observatory-muted">
        Not connected yet. Nothing you type here is sent anywhere.
      </p>
      <div className="mt-3 flex gap-2">
        <textarea
          disabled
          rows={2}
          aria-label="Message (chat not connected)"
          aria-describedby={noteId}
          placeholder="Chat is not available yet"
          className="min-w-0 flex-1 resize-none rounded-md border border-white/10 bg-transparent px-2 py-1.5 text-xs text-observatory-ink opacity-50"
        />
        <button
          type="button"
          disabled
          aria-describedby={noteId}
          className="self-end rounded-md border border-white/10 px-3 py-1.5 font-mono text-xs text-observatory-muted opacity-50"
        >
          Send
        </button>
      </div>
    </section>
  );
}
