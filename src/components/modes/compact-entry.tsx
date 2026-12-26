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
      "See what I contributed to each featured project and follow the evidence behind it. You can download my résumé or get in touch from the same screen.",
    action: "bg-observatory-amber",
  },
  explorer: {
    icon: Compass,
    task: "Follow a project’s story",
    detail:
      "Follow AquaVeda from its first prototype to v2. Compare what changed between versions, then discover other projects that use the same technologies.",
    action: "bg-observatory-violet",
  },
  engineer: {
    icon: Workflow,
    task: "Inspect engineering decisions",
    detail:
      "Explore how projects handle problems like a network failure. Compare design trade-offs in the Engine Room and follow the evidence back to source code.",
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
  const sheet = useRef<HTMLDialogElement>(null);
  const pending = useRef<ObservatoryMode | null>(null);
  const path = choice && paths[choice];

  useEffect(() => {
    const dialog = sheet.current;
    if (!dialog || !choice) return;
    dialog.showModal();
    const onBack = () => {
      dialog.close();
      setChoice(null);
      if (pending.current) enter(pending.current);
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      dialog.close();
    };
  }, [choice, enter]);

  function preview(mode: ObservatoryMode) {
    // Back dismisses the explanation without changing the shared project URL.
    history.pushState({ ...history.state, perspectivePreview: mode }, "");
    setChoice(mode);
  }

  function dismiss(selected: ObservatoryMode | null = null) {
    if (!choice) return;
    pending.current = selected;
    if (history.state?.perspectivePreview === choice) history.back();
    else {
      sheet.current?.close();
      setChoice(null);
      if (selected) enter(selected);
    }
  }

  return (
    <section
      aria-labelledby="entry-title"
      className="mx-auto max-w-lg text-observatory-ink"
    >
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-observatory-amber">
        {profileData.name} · Portfolio
      </p>
      <h1
        id="entry-title"
        className="mb-5 mt-2 text-[clamp(1.625rem,7vw,2rem)] font-medium leading-tight tracking-tight"
      >
        Choose your <span className="text-observatory-amber">perspective.</span>
      </h1>
      <div className="grid gap-3">
        {MODE_ORDER.map((mode) => {
          const { icon: Icon, task } = paths[mode];
          return (
            <button
              type="button"
              key={mode}
              aria-haspopup="dialog"
              onClick={() => preview(mode)}
              className={`flex w-full items-center gap-3 rounded-2xl border bg-observatory-panel/95 p-3 text-left ${focus} ${MODE_PILL_BORDER[mode]}`}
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
                <span className="mt-1 block text-base leading-5">{task}</span>
              </span>
              <ChevronRight aria-hidden="true" size={18} className="shrink-0" />
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-observatory-muted">
        Tap a card to learn more before entering.
      </p>
      {choice && path && (
        <dialog
          ref={sheet}
          aria-labelledby="perspective-title"
          aria-describedby="perspective-detail"
          onCancel={(event) => {
            event.preventDefault();
            dismiss();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) dismiss();
          }}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-observatory-ink backdrop:bg-black/65 backdrop:backdrop-blur-sm open:flex open:items-end open:justify-center"
        >
          <div
            className={`max-h-[calc(100dvh-1rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border bg-observatory-panel p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${MODE_PILL_BORDER[choice]}`}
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
                onClick={() => dismiss()}
                aria-label="Close explanation"
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/20 ${focus}`}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p id="perspective-detail" className="my-4 text-base leading-6">
              {path.detail}
            </p>
            <button
              type="button"
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-3 py-3 font-medium text-observatory-surface ${path.action} ${focus}`}
              onClick={() => dismiss(choice)}
            >
              Enter {MODE_GATEWAY_CONTENT[choice].title}{" "}
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>
        </dialog>
      )}
    </section>
  );
}
