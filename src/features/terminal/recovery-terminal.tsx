"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DELETED_MESSAGE,
  clearSimulatedDeletion,
  runRecoveryCommand,
} from "@/features/terminal/simulated-deletion";

interface Block {
  input?: string;
  lines: string[];
}

/**
 * What is left once the Observatory is "deleted": a dark screen and a small
 * Terminal. It stands alone on purpose. It reads no shell state, so it works
 * with the normal shell not mounted at all.
 */
export function RecoveryTerminal() {
  const [blocks, setBlocks] = useState<Block[]>([{ lines: [DELETED_MESSAGE] }]);
  const [value, setValue] = useState("");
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
    if (!input) return;
    const result = runRecoveryCommand(input);
    setBlocks((current) => [...current, { input, lines: result.lines }]);
    if (result.reset) clearSimulatedDeletion();
  };

  return (
    <main
      aria-label="Observatory deleted"
      className="flex min-h-dvh items-center justify-center bg-black p-4 font-mono text-xs text-neutral-300"
    >
      <section
        aria-label="Recovery terminal"
        className="flex w-full max-w-xl flex-col border border-white/10 bg-black"
        onClick={() => inputRef.current?.focus()}
      >
        <div
          ref={outputRef}
          role="log"
          aria-label="Terminal output"
          tabIndex={0}
          className="max-h-[60dvh] min-h-[8rem] space-y-2 overflow-y-auto p-3 focus-visible:outline focus-visible:outline-1 focus-visible:outline-current"
        >
          {blocks.map((block, index) => (
            <div key={index}>
              {block.input !== undefined ? (
                <p className="text-neutral-100">
                  <span aria-hidden="true">› </span>
                  {block.input}
                </p>
              ) : null}
              {block.lines.map((line, lineIndex) => (
                <pre
                  key={lineIndex}
                  className="whitespace-pre-wrap break-words font-mono"
                >
                  {line}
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
          <span aria-hidden="true">›</span>
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label="Terminal input"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-neutral-100 outline-none"
          />
        </form>
      </section>
    </main>
  );
}
