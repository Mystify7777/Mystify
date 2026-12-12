"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { useSessionLog } from "@/components/shell/session-log";
import { getProjects } from "@/data/registry/store";
import {
  ERROR,
  formatLog,
  runTerminalCommand,
  type TerminalContext,
} from "@/features/terminal/terminal-commands";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface Block {
  /** What was typed. Absent for the opening banner. */
  input?: string;
  lines: string[];
}

const BANNER_LOG_LINES = 5;

function readContext(mode: AppProps["mode"]): TerminalContext {
  const state = useObservatoryStore.getState();
  return {
    mode,
    openWindows: state.windows
      .filter((window) => window.isOpen)
      .map((window) => window.title),
    notifications: state.notifications.filter((item) => !item.archived).length,
    log: useSessionLog.getState().entries,
    projects: getProjects().map((project) => ({
      id: project.id,
      name: project.name,
      status: project.status,
    })),
    commandIds: new Set(state.commands.map((command) => command.id)),
    online: navigator.onLine,
    secure: window.location.protocol === "https:",
  };
}

/**
 * Engineer's command line. It only reads what the session holds (the shell
 * log, open windows, the registry) and opens things through the same shell
 * commands the palette uses. Nothing here is simulated.
 */
export function TerminalApp({ mode }: AppProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => {
    const recent = formatLog(
      useSessionLog.getState().entries,
      BANNER_LOG_LINES,
    );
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

  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    const output = outputRef.current;
    if (output) output.scrollTop = output.scrollHeight;
  }, [blocks]);

  const submit = () => {
    const input = value.trim();
    setValue("");
    cursor.current = null;
    if (!input) return;
    history.current.push(input);

    const result = runTerminalCommand(input, readContext(mode));
    setBlocks((current) => [
      ...(result.clear ? [] : current),
      ...(result.clear ? [] : [{ input, lines: result.lines }]),
    ]);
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
        className="max-h-[50dvh] min-h-[12rem] flex-1 space-y-3 overflow-y-auto p-3 focus-visible:outline focus-visible:outline-1 focus-visible:outline-observatory-cyan"
      >
        {blocks.map((block, index) => (
          <div key={index}>
            {block.input !== undefined ? (
              <p className="text-observatory-cyan">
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
        <span aria-hidden="true" className="text-observatory-cyan">
          ›
        </span>
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              recall(-1);
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              recall(1);
            }
          }}
          aria-label="Terminal input"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-observatory-ink outline-none placeholder:text-observatory-muted"
          placeholder="help"
        />
      </form>
    </section>
  );
}
