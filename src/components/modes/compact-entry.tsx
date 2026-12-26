import { ChevronRight, Compass, FileText, Workflow, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
  type ObservatoryMode,
} from "./mode-gateway";
import { MODE_TEXT, MODE_PILL_BORDER } from "@/components/shell/mode-accent";
import { profileData } from "@/data/profile/data";

const paths = {
  recruiter: {
    icon: FileText,
    task: "Review my work",
    detail:
      "Review my role in each project, download my résumé or get in touch.",
    action: "bg-observatory-amber",
  },
  explorer: {
    icon: Compass,
    task: "Follow a project’s story",
    detail:
      "Follow AquaVeda from prototype to v2 and see why each version changed.",
    action: "bg-observatory-violet",
  },
  engineer: {
    icon: Workflow,
    task: "Compare trade-offs",
    detail: "Trace design decisions in the Engine Room back to the code.",
    action: "bg-observatory-cyan",
  },
};

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-ink";

export function CompactEntry({
  enter,
}: {
  enter: (mode: ObservatoryMode) => void;
}) {
  const [choice, setChoice] = useState<ObservatoryMode | null>(null);
  const pending = useRef<ObservatoryMode | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const path = choice && paths[choice];

  useEffect(() => {
    if (!choice) return;
    function onBack() {
      setChoice(null);
      if (pending.current) enter(pending.current);
      else trigger.current?.focus();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        history.back();
      }
    }
    window.addEventListener("popstate", onBack);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("keydown", onKey);
    };
  }, [choice, enter]);

  function preview(mode: ObservatoryMode, button: HTMLButtonElement) {
    if (choice === mode) {
      history.back();
      return;
    }
    // Comparing three cards is one navigation step. Only the first opens it.
    if (!choice)
      history.pushState({ ...history.state, perspectivePreview: true }, "");
    trigger.current = button;
    setChoice(mode);
  }

  return (
    <section
      aria-labelledby="entry-title"
      className="mx-auto max-w-lg text-observatory-ink [@media(max-height:480px)_and_(min-width:640px)]:grid [@media(max-height:480px)_and_(min-width:640px)]:max-w-4xl [@media(max-height:480px)_and_(min-width:640px)]:grid-cols-2 [@media(max-height:480px)_and_(min-width:640px)]:gap-x-5"
    >
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-observatory-amber">
          {profileData.name} · Portfolio
        </p>
        <h1
          id="entry-title"
          className="mb-5 mt-2 max-[360px]:mb-3 max-[360px]:text-2xl text-[clamp(1.625rem,7vw,2rem)] font-medium leading-tight tracking-tight"
        >
          Choose your{" "}
          <span className="text-observatory-amber">perspective.</span>
        </h1>
        <div className="grid gap-3 max-[360px]:gap-2">
          {MODE_ORDER.map((mode) => {
            const { icon: Icon, task } = paths[mode];
            return (
              <button
                type="button"
                key={mode}
                aria-expanded={choice === mode}
                aria-controls="entry-detail"
                onClick={(event) => preview(mode, event.currentTarget)}
                className={`flex w-full items-center gap-3 rounded-2xl border bg-observatory-panel/95 px-3 py-2.5 text-left ${focus} ${MODE_PILL_BORDER[mode]} ${choice === mode ? MODE_TEXT[mode] + " !border-current ring-1 ring-current" : ""}`}
              >
                <Icon
                  aria-hidden="true"
                  size={22}
                  className={`shrink-0 ${MODE_TEXT[mode]}`}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`flex flex-wrap items-center gap-x-2 font-mono text-xs uppercase tracking-wider ${MODE_TEXT[mode]}`}
                  >
                    {MODE_GATEWAY_CONTENT[mode].title}
                    {mode === "recruiter" && (
                      <span className="rounded-full border border-current/40 px-1.5 text-[10px] tracking-normal">
                        Recommended
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-base leading-5 text-observatory-ink">
                    {task}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  size={18}
                  className={
                    choice === mode ? "shrink-0 rotate-90" : "shrink-0"
                  }
                />
              </button>
            );
          })}
        </div>
      </div>
      <div
        id="entry-detail"
        aria-live="polite"
        aria-atomic="true"
        className="mt-3 self-center max-[360px]:mt-2"
      >
        {choice && path ? (
          <section
            aria-labelledby="perspective-title"
            className={`rounded-2xl border bg-observatory-panel/95 px-4 pb-4 pt-2 ${MODE_PILL_BORDER[choice]}`}
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="perspective-title"
                className={`text-2xl font-medium ${MODE_TEXT[choice]}`}
              >
                {MODE_GATEWAY_CONTENT[choice].title}
              </h2>
              <button
                type="button"
                onClick={() => history.back()}
                aria-label="Close explanation"
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/20 ${focus}`}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p
              id="perspective-detail"
              className="mb-3 mt-1 text-[15px] leading-[1.4]"
            >
              {path.detail}
            </p>
            <button
              type="button"
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-3 py-3 font-medium text-observatory-surface ${path.action} ${focus}`}
              onClick={() => {
                pending.current = choice;
                history.back();
              }}
            >
              Enter {MODE_GATEWAY_CONTENT[choice].title}{" "}
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </section>
        ) : (
          <p className="text-sm text-observatory-muted">
            Tap a card to learn more before entering.
          </p>
        )}
      </div>
    </section>
  );
}
