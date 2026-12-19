"use client";

import { useMemo } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { ASSISTANT_ACCENT } from "@/features/assistant/accent";
import { ChatSlot } from "@/features/assistant/chat-slot";
import {
  buildAssistantView,
  type GuideStop,
} from "@/features/assistant/view-model";
import { useObservatoryStore } from "@/state/use-observatory-store";

const EYEBROW =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted";
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-ink";
const TOUCH = "[@media(pointer:coarse)]:min-h-11";

function Stop({
  stop,
  accent,
}: {
  stop: GuideStop;
  accent: (typeof ASSISTANT_ACCENT)[keyof typeof ASSISTANT_ACCENT];
}) {
  const body = (
    <>
      <span className={`block text-sm font-medium ${accent.text}`}>
        {stop.label}
      </span>
      <span className="mt-0.5 block text-xs leading-5 text-observatory-muted">
        {stop.why}
      </span>
    </>
  );
  const box = `block w-full rounded-xl border ${accent.border} p-3 text-left ${accent.hover} ${TOUCH} ${FOCUS}`;
  return (
    <li data-guide-stop={stop.id}>
      {stop.href ? (
        <a
          href={stop.href}
          target="_blank"
          rel="noopener noreferrer"
          className={box}
        >
          {body}
        </a>
      ) : (
        <button type="button" onClick={stop.execute} className={box}>
          {body}
        </button>
      )}
    </li>
  );
}

/**
 * The Assistant: a fixed, mode-aware guide to the Observatory, with a reserved
 * and clearly disabled slot for a live chat. It reads the shell's commands to
 * offer only destinations the visitor can open now; it owns no domain data and
 * states nothing about any project. The selected question is the app's own
 * `intent.view`, so it survives the window being moved or restored.
 */
export function AssistantApp({ mode, intent, navigate }: AppProps) {
  const commands = useObservatoryStore((state) => state.commands);
  const view = useMemo(
    () => buildAssistantView(mode, commands, intent?.view),
    [mode, commands, intent?.view],
  );
  const accent = ASSISTANT_ACCENT[view.mode];

  return (
    <article
      aria-label={view.label}
      data-assistant-mode={view.mode}
      className="flex flex-col gap-5 p-4"
    >
      <header>
        <p className={`${EYEBROW} ${accent.text}`}>{view.label}</p>
        <p className="mt-2 text-sm leading-6 text-observatory-ink">
          {view.intro}
        </p>
      </header>

      {view.stops.length > 0 ? (
        <section aria-labelledby="assistant-go">
          <h3 id="assistant-go" className={EYEBROW}>
            Go to
          </h3>
          <ul className="mt-2 flex flex-col gap-2">
            {view.stops.map((stop) => (
              <Stop key={stop.id} stop={stop} accent={accent} />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="assistant-questions">
        <h3 id="assistant-questions" className={EYEBROW}>
          Common questions
        </h3>
        <ul className="mt-2 flex flex-col gap-2">
          {view.questions.map((item) => {
            const open = view.selected?.id === item.id;
            const answerId = `assistant-answer-${item.id}`;
            return (
              <li
                key={item.id}
                data-guide-question={item.id}
                className="rounded-xl border border-white/10"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={answerId}
                  onClick={() => navigate({ view: open ? "" : item.id })}
                  className={`w-full rounded-xl p-3 text-left text-sm text-observatory-ink ${TOUCH} ${FOCUS}`}
                >
                  {item.question}
                </button>
                {open ? (
                  <p
                    id={answerId}
                    className="px-3 pb-3 text-xs leading-5 text-observatory-muted"
                  >
                    {item.answer}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="assistant-facts">
        <h3 id="assistant-facts" className={EYEBROW}>
          How this mode works
        </h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
          {view.facts.map((fact) => (
            <div key={fact.label} className="contents">
              <dt className="text-observatory-muted">{fact.label}</dt>
              <dd className="font-mono text-observatory-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ChatSlot />
    </article>
  );
}
