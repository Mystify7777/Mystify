"use client";

import React, { useEffect, useRef, useState } from "react";
import { FALLBACK_MODE, type AppProps } from "@/components/shell/apps/contract";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import { useSessionLog } from "@/components/shell/session-log";
import { profileData } from "@/data/profile/data";
import { getProjects, getRegistryCounts } from "@/data/registry/store";
import { CHAOS_COMPONENTS, useChaos } from "@/components/shell/chaos";
import { RECRUITER_SEQUENCE } from "@/features/recruiter/flagship-content";
import { RECRUITER_IDENTITY } from "@/features/recruiter/recruiter-content";
import {
  ERROR,
  formatLog,
  runTerminalCommand,
  type TerminalContext,
} from "@/features/terminal/terminal-commands";
import { useObservatoryStore } from "@/state/use-observatory-store";
import {
  DELETED_MESSAGE,
  DELETION_LINES,
  isDeletionCommand,
  prefersReducedMotion,
  setSimulatedDeletion,
} from "@/features/terminal/simulated-deletion";
import packageJson from "../../../package.json";

interface Block {
  /** What was typed. Absent for the opening banner. */
  input?: string;
  lines: string[];
}

const BANNER_LOG_LINES = 5;
/** Pause between the fake deletion's lines, and before the screen goes dark. */
const DELETION_LINE_MS = 120;
const DELETION_HOLD_MS = 900;

const STORAGE_PREFIXES = ["observatory.", "mystify-observatory:"];

/** What this site keeps in the browser, by key and size. Best effort. */
function readStorage() {
  try {
    return Object.keys(window.localStorage)
      .filter((key) =>
        STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix)),
      )
      .sort()
      .map((key) => ({
        key,
        size: (window.localStorage.getItem(key) ?? "").length,
      }));
  } catch {
    return [];
  }
}

function windowState(item: {
  isOpen: boolean;
  isMinimized: boolean;
  isSuspended?: boolean;
}) {
  if (item.isSuspended) return "suspended";
  if (!item.isOpen) return "closed";
  return item.isMinimized ? "minimized" : "open";
}

function readContext(
  mode: AppProps["mode"],
  history: readonly string[],
): TerminalContext {
  const state = useObservatoryStore.getState();
  const chaosOff = useChaos.getState().off;
  return {
    mode,
    history,
    now: new Date(),
    secondsSinceLoad: Math.floor(performance.now() / 1000),
    version: packageJson.version,
    visitor: { name: profileData.name, role: RECRUITER_IDENTITY.role },
    registryCounts: { ...getRegistryCounts() },
    chaos: CHAOS_COMPONENTS.map((item) => ({
      label: item.label,
      off: chaosOff.includes(item.id),
    })),
    storage: readStorage(),
    environment: {
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      reducedMotion:
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
        false,
      language: navigator.language,
      pixelRatio: window.devicePixelRatio,
    },
    windowStates: state.windows.map((item) => ({
      title: item.title,
      state: windowState(item),
    })),
    openWindows: state.windows
      .filter((window) => window.isOpen)
      .map((window) => window.title),
    notifications: state.notifications.filter((item) => !item.archived).length,
    log: useSessionLog.getState().entries,
    projects: getProjects().map((project) => ({
      id: project.id,
      name: project.name,
      status: project.status,
      summary: project.summary,
      technologies: project.technologies ?? [],
    })),
    featured: RECRUITER_SEQUENCE,
    commandIds: new Set(state.commands.map((command) => command.id)),
    actions: state.commands.flatMap((command) =>
      command.terminal
        ? [
            {
              id: command.id,
              binding: command.terminal,
              unavailable: command.unavailable,
            },
          ]
        : [],
    ),
    online: navigator.onLine,
    secure: window.location.protocol === "https:",
  };
}

/**
 * The command line, shared by every mode. It only reads what the session holds
 * (the shell log, open windows, the registry) and opens things through the same
 * shell commands the palette uses. Nothing here is simulated. Which commands
 * answer is decided when one runs, from the mode the shell is in at that
 * moment, so switching modes with this window open takes effect on the next
 * line typed.
 */
export function TerminalApp({ mode }: AppProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => {
    // The session log is a reading of the running session, so Recruiter's
    // short Terminal does not open on it.
    const recent =
      mode === "recruiter"
        ? []
        : formatLog(useSessionLog.getState().entries, BANNER_LOG_LINES);
    return [
      {
        lines: [
          "Mystify Observatory terminal. Type help for commands.",
          ...(recent.length ? ["", "Recent session log:", ...recent] : []),
        ],
      },
    ];
  });
  const [value, setValue] = useState("");
  const history = useRef<string[]>([]);
  const cursor = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  // The "sudo rm -rf" easter egg: lines printed on a timer, then the flag is
  // set. Closing the window mid-way cancels it, and nothing was changed.
  const [deleting, setDeleting] = useState(false);
  const stopDeletion = useRef<(() => void) | null>(null);
  const skipDeletion = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDeletion.current?.(), []);

  const playDeletion = (input: string) => {
    const lines = [...DELETION_LINES, "", DELETED_MESSAGE];
    const reduced = prefersReducedMotion();
    let shown = 0;
    let timer: number | undefined;
    const show = (count: number) => {
      shown = count;
      setBlocks((current) => [
        ...current.slice(0, -1),
        { input, lines: lines.slice(0, count) },
      ]);
    };
    const finish = () => {
      window.clearTimeout(timer);
      stopDeletion.current = null;
      skipDeletion.current = null;
      setSimulatedDeletion();
    };
    const step = () => {
      show(shown + 1);
      timer = window.setTimeout(
        shown >= lines.length ? finish : step,
        shown >= lines.length ? DELETION_HOLD_MS : DELETION_LINE_MS,
      );
    };
    setDeleting(true);
    setBlocks((current) => [...current, { input, lines: [] }]);
    stopDeletion.current = () => window.clearTimeout(timer);
    if (reduced) {
      // Everything at once, then straight to the deleted screen.
      show(lines.length);
      finish();
      return;
    }
    // Escape, or any key in the input, skips the show and goes to the end.
    skipDeletion.current = () => {
      window.clearTimeout(timer);
      show(lines.length);
      finish();
    };
    step();
  };

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    const output = outputRef.current;
    if (output) output.scrollTop = output.scrollHeight;
  }, [blocks]);

  const submit = () => {
    const input = value.trim();
    setValue("");
    cursor.current = null;
    if (!input || deleting) return;
    history.current.push(input);

    if (isDeletionCommand(input)) {
      playDeletion(input);
      return;
    }

    // The mode now, not the one this window was opened in.
    const current = useObservatoryStore.getState().mode ?? FALLBACK_MODE;
    const result = runTerminalCommand(
      input,
      readContext(current, history.current),
    );
    setBlocks((current) => [
      ...(result.clear ? [] : current),
      ...(result.clear ? [] : [{ input, lines: result.lines }]),
    ]);
    // The same mode action the mode switcher calls: one place a mode is kept.
    if (result.switchMode) {
      useObservatoryStore.getState().setMode(result.switchMode);
    }
    if (result.execute) {
      useObservatoryStore
        .getState()
        .commands.find((command) => command.id === result.execute)
        ?.execute();
    }
  };

  const recall = (step: -1 | 1) => {
    const entries = history.current;
    if (entries.length === 0) return;
    const next =
      cursor.current === null
        ? step === -1
          ? entries.length - 1
          : null
        : cursor.current + step;
    if (next === null || next >= entries.length) {
      cursor.current = null;
      setValue("");
    } else if (next >= 0) {
      cursor.current = next;
      setValue(entries[next]);
    }
  };

  return (
    <section
      aria-label="Terminal"
      className="flex min-h-[16rem] flex-col bg-observatory-surface font-mono text-xs text-observatory-ink"
      onClick={() => inputRef.current?.focus()}
    >
      <div
        ref={outputRef}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}
        className="max-h-[50dvh] min-h-[12rem] flex-1 space-y-3 overflow-y-auto p-3 focus-visible:outline focus-visible:outline-1 focus-visible:outline-current"
      >
        {blocks.map((block, index) => (
          <div key={index}>
            {block.input !== undefined ? (
              <p className={MODE_TEXT[mode]}>
                <span aria-hidden="true">› </span>
                {block.input}
              </p>
            ) : null}
            {block.lines.map((line, lineIndex) => (
              <pre
                key={lineIndex}
                className={`whitespace-pre-wrap break-words font-mono ${
                  line.startsWith(ERROR)
                    ? "text-red-400"
                    : "text-observatory-muted"
                }`}
              >
                {line || " "}
              </pre>
            ))}
          </div>
        ))}
      </div>
      <form
        className="flex items-center gap-2 border-t border-white/10 px-3 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <span aria-hidden="true" className={MODE_TEXT[mode]}>
          ›
        </span>
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (skipDeletion.current && event.key === "Escape") {
              event.preventDefault();
              skipDeletion.current();
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              recall(-1);
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              recall(1);
            }
          }}
          aria-label="Terminal input"
          aria-describedby={deleting ? "terminal-skip" : undefined}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-observatory-ink outline-none placeholder:text-observatory-muted"
          placeholder="help"
        />
      </form>
      {deleting ? (
        <p
          id="terminal-skip"
          className="border-t border-white/10 px-3 py-1 text-observatory-muted"
        >
          Press Escape to skip.
        </p>
      ) : null}
    </section>
  );
}
