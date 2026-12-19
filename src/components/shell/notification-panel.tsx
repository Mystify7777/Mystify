"use client";

import React, { forwardRef } from "react";
import {
  isFaded,
  severityOf,
  timeAgo,
} from "@/components/shell/notification-model";
import type { ShellNotification } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const EMPTY: Record<ObservatoryMode, { title: string; hint: string }> = {
  recruiter: {
    title: "You're all clear.",
    hint: "Nothing new to report.",
  },
  explorer: {
    title: "The observatory is quiet.",
    hint: "Listen closely...",
  },
  engineer: {
    title: "All systems nominal.",
    hint: "No new events.",
  },
};

const ACCENT: Record<ObservatoryMode, { bar: string; text: string }> = {
  recruiter: { bar: "bg-observatory-amber", text: "text-observatory-amber" },
  explorer: { bar: "bg-observatory-violet", text: "text-observatory-violet" },
  engineer: { bar: "bg-observatory-cyan", text: "text-observatory-cyan" },
};

const SEVERITY_LABEL = {
  info: "Info",
  warning: "Warning",
  important: "Important",
} as const;

const ACTION =
  "rounded px-1.5 py-0.5 font-mono text-[10px] text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-1";

interface NotificationPanelProps {
  mode: ObservatoryMode;
  items: readonly ShellNotification[];
  now: number;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onMarkAllRead: () => void;
}

/**
 * The bell's dropdown: a flat, newest-first list. Recruiter has no actions at
 * all (opening it marks everything read), Explorer can dismiss one or clear
 * all, Engineer can dismiss one or mark all read by hand. The wireframe's categories are not drawn: nothing here
 * carries one.
 */
export const NotificationPanel = forwardRef<
  HTMLElement,
  NotificationPanelProps
>(function NotificationPanel(
  { mode, items, now, onDismiss, onClearAll, onMarkAllRead },
  ref,
) {
  const accent = ACCENT[mode];
  const empty = EMPTY[mode];
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label="Notifications panel"
      className="absolute right-0 top-8 [@media(pointer:coarse)]:top-10 z-[1150] max-h-[min(30rem,70dvh)] w-[min(22.5rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-white/10 bg-observatory-elevated shadow-2xl outline-none"
    >
      <header className="flex h-9 items-center justify-between border-b border-white/10 px-3">
        <h2 className="font-mono text-[11px] text-observatory-ink">
          Notifications
        </h2>
        {mode === "explorer" && items.length > 0 ? (
          <button type="button" className={ACTION} onClick={onClearAll}>
            Clear all
          </button>
        ) : null}
        {mode === "engineer" && items.some((item) => !item.read) ? (
          <button type="button" className={ACTION} onClick={onMarkAllRead}>
            Mark all read
          </button>
        ) : null}
      </header>
      {items.length === 0 ? (
        <div className="px-4 py-6 text-center">
          <p className={`text-sm ${accent.text}`}>{empty.title}</p>
          <p className="mt-1 text-xs text-observatory-muted">{empty.hint}</p>
        </div>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              data-unread={!item.read || undefined}
              data-faded={isFaded(item, now) || undefined}
              className={`relative flex items-start gap-3 border-b border-white/5 px-3 py-2.5 last:border-b-0 ${
                isFaded(item, now) ? "opacity-60" : ""
              }`}
            >
              {!item.read ? (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-0.5 ${accent.bar}`}
                />
              ) : null}
              <p className="min-w-0 flex-1 text-xs leading-5 text-observatory-ink">
                <span className="sr-only">
                  {SEVERITY_LABEL[severityOf(item)]}
                  {item.read ? "" : ", unread"}:{" "}
                </span>
                {item.message}
              </p>
              <span className="shrink-0 font-mono text-[10px] leading-5 text-observatory-muted">
                {timeAgo(item.createdAt, now)}
              </span>
              {mode !== "recruiter" ? (
                <button
                  type="button"
                  aria-label={`Dismiss: ${item.message}`}
                  className="shrink-0 rounded px-1 font-mono text-xs leading-5 text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-1"
                  onClick={() => onDismiss(item.id)}
                >
                  ×
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
});
