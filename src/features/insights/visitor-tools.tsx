"use client";

import { clientId } from "@/lib/client-id";
import { useEffect, useRef, useState } from "react";
import {
  MAX_MESSAGE,
  type Category,
  type Feedback,
} from "@mystify/insights/contract";
import { useSheetHistory } from "@/components/shell/use-sheet-history";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useObservatoryStore } from "@/state/use-observatory-store";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import {
  locationFor,
  privacyRequested,
  readConsent,
  initializeMeasurement,
  startMeasurement,
  writeConsent,
} from "./measurement";

const action =
  "min-h-11 rounded-lg border border-white/20 px-4 text-sm text-observatory-ink hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber";
const field =
  "mt-1 block w-full rounded-lg border border-white/20 bg-observatory-panel p-2 text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber";

export const OPEN_FEEDBACK_EVENT = "observatory:open-feedback";

function FeedbackForm({ mode }: { mode: ObservatoryMode }) {
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<Category>("suggestion");
  const [status, setStatus] = useState<
    "idle" | "pending" | "success" | "failure" | "limited"
  >("idle");
  const attempt = useRef<string | null>(null);
  const pending = status === "pending";
  function changed() {
    setStatus("idle");
    attempt.current = null;
  }
  async function send() {
    if (!message.trim() || pending) return;
    setStatus("pending");
    try {
      attempt.current ??= clientId();
      const entry: Feedback = {
        submissionId: attempt.current,
        mode,
        category,
        message: message.trim(),
      };
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
        credentials: "omit",
        referrerPolicy: "strict-origin",
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 429) {
        setStatus("limited");
        return;
      }
      if (!res.ok || (await res.json()).ok !== true) throw new Error();
      setMessage("");
      attempt.current = null;
      setStatus("success");
    } catch {
      setStatus("failure");
    }
  }
  return (
    <form
      className="space-y-3 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <p className="text-observatory-muted">
        What worked well? What got in your way? Your note goes privately to the
        portfolio owner with the current mode. Leave out personal details.
      </p>
      <label className="block">
        Category
        <select
          className={field}
          disabled={pending}
          value={category}
          onChange={(e) => {
            changed();
            setCategory(e.target.value as Category);
          }}
        >
          <option value="suggestion">Suggestion</option>
          <option value="problem">Problem</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="block">
        Your feedback
        <textarea
          rows={4}
          required
          maxLength={MAX_MESSAGE}
          disabled={pending}
          className={field}
          value={message}
          onChange={(e) => {
            changed();
            setMessage(e.target.value);
          }}
        />
      </label>
      <div className="flex items-center justify-between gap-3">
        <button
          className={action + " bg-white/10 disabled:opacity-50"}
          disabled={pending || !message.trim()}
        >
          {pending ? "Saving…" : "Send feedback"}
        </button>
        <span className="font-mono text-xs text-observatory-muted">
          {message.length} / {MAX_MESSAGE}
        </span>
      </div>
      <p role="status">
        {status === "success"
          ? "Thank you. Your feedback was saved."
          : status === "failure"
            ? "Couldn’t confirm your feedback was saved. Please try again."
            : status === "limited"
              ? "Too many attempts. Please try again in ten minutes."
              : ""}
      </p>
    </form>
  );
}

interface Props {
  compact?: boolean;
  mode: ObservatoryMode;
  project: string | null;
  palette: boolean;
  paused: boolean;
  buttonClass: string;
}

export function VisitorTools({
  compact = false,
  mode,
  project,
  palette,
  paused,
  buttonClass,
}: Props) {
  const [open, setOpen] = useState(false);
  const finish = useSheetHistory(
    "feedback",
    compact && open,
    () => setOpen(false),
    () => setOpen(true),
  );
  const close = () => finish();
  const [visitor, setVisitor] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const active = useObservatoryStore((state) =>
    state.windows.find((w) => w.id === state.activeWindowId),
  );
  const measurement = useRef<ReturnType<typeof startMeasurement> | null>(null);

  useEffect(() => {
    const openFeedback = () => {
      setVisitor(readConsent());
      setOpen(true);
    };
    window.addEventListener(OPEN_FEEDBACK_EVENT, openFeedback);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, openFeedback);
  }, []);

  useEffect(() => {
    const sync = () => setVisitor(readConsent());
    setVisitor(initializeMeasurement());
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);
  useEffect(() => {
    if (!visitor) return;
    const timer = startMeasurement(visitor, null);
    measurement.current = timer;
    return () => {
      timer.stop();
      measurement.current = null;
    };
  }, [visitor]);
  useEffect(() => {
    measurement.current?.move(
      paused || open ? null : locationFor(mode, active, project, palette),
    );
  }, [visitor, mode, active, project, palette, open, paused]);

  function toggle(enabled: boolean) {
    try {
      writeConsent(enabled);
      const stored = readConsent();
      setVisitor(stored);
      setError(Boolean(stored) !== enabled);
    } catch {
      setVisitor(null);
      setError(true);
    }
  }

  return (
    <>
      <button
        type="button"
        className={buttonClass + " min-h-11"}
        onClick={() => {
          setVisitor(readConsent());
          setOpen(true);
        }}
      >
        Feedback &amp; privacy
        {visitor && (
          <span aria-hidden="true" className="block text-[11px]">
            Analytics on
          </span>
        )}
      </button>
      {open && (
        <ModalOverlay
          title="Feedback & privacy"
          sheet={compact}
          onClose={close}
        >
          <FeedbackForm mode={mode} />
          <div className="my-4 space-y-2 border-t border-white/10 pt-3 text-left">
            <label className="flex min-h-11 items-center gap-3">
              <input
                className="size-5"
                type="checkbox"
                checked={!!visitor}
                disabled={privacyRequested()}
                onChange={(e) => toggle(e.target.checked)}
              />
              Share usage statistics
            </label>
            <p className="text-xs leading-5 text-observatory-muted">
              On by default for new visitors. A random browser ID measures
              visits and active time by mode, app and project. The ID renews
              after 90 days. Turn this off to remove the ID and stop tracking.
              Activity expires after 30 days. Previously saved data stays
              separate from your feedback. Visitors can see rounded totals for
              groups of at least 10 browsers.
            </p>
            {privacyRequested() && (
              <p>Your browser has requested no tracking.</p>
            )}
            {error && (
              <p role="alert">
                Couldn’t save your preference. Check your browser storage
                settings.
              </p>
            )}
          </div>
          <button type="button" className={action} onClick={close}>
            Close
          </button>
        </ModalOverlay>
      )}
    </>
  );
}
