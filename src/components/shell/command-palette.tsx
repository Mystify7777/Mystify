"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  buildSections,
  commandGroup,
  GROUP_LABEL,
} from "@/components/shell/command-palette-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** Lets Ctrl/⌘+K and "/" open the palette from anywhere. */
  onOpen?: () => void;
}

const RECENT_LIMIT = 4;
// Opening the palette from inside itself would just close it again.
const HIDDEN_COMMANDS = new Set(["shell.open-palette"]);

const ACCENT: Record<
  ObservatoryMode,
  { frame: string; active: string; text: string; badge: string }
> = {
  recruiter: {
    frame: "border-observatory-amber/30",
    active: "bg-observatory-amber/10",
    text: "text-observatory-amber",
    badge: "border-observatory-amber/40 text-observatory-amber",
  },
  explorer: {
    frame: "border-observatory-violet/30",
    active: "bg-observatory-violet/10",
    text: "text-observatory-violet",
    badge: "border-observatory-violet/40 text-observatory-violet",
  },
  engineer: {
    frame: "border-observatory-cyan/30",
    active: "bg-observatory-cyan/10",
    text: "text-observatory-cyan",
    badge: "border-observatory-cyan/40 text-observatory-cyan",
  },
};

const EMPTY: Record<ObservatoryMode, string> = {
  recruiter: "No matching actions. Try a different search.",
  explorer: "The observatory found nothing. Try looking wider.",
  engineer: "0 commands matched.",
};

const footerCount = (mode: ObservatoryMode, count: number) =>
  mode === "recruiter"
    ? `${count} ${count === 1 ? "action" : "actions"} available`
    : mode === "explorer"
      ? `${count} ${count === 1 ? "action" : "actions"} catalogued`
      : `Commands: ${count}`;

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function CommandPalette({ open, onClose, onOpen }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const mode = useObservatoryStore((state) => state.mode) ?? "recruiter";
  const allCommands = useObservatoryStore((state) => state.commands);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo(
    () => allCommands.filter((command) => !HIDDEN_COMMANDS.has(command.id)),
    [allCommands],
  );
  const sections = useMemo(
    () => buildSections(commands, query, recentIds),
    [commands, query, recentIds],
  );
  const flat = useMemo(
    () => sections.flatMap((section) => section.commands),
    [sections],
  );
  const active = flat.find((command) => command.id === activeId) ?? flat[0];

  // Global triggers while closed: Ctrl/⌘+K, or "/" outside a text field.
  useEffect(() => {
    if (open || !onOpen) return;
    const onKey = (event: KeyboardEvent) => {
      const chord =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      const slash =
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditable(event.target);
      if (!chord && !slash) return;
      event.preventDefault();
      onOpen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  // Focus the search field, and hand focus back to whatever opened the palette.
  // This cleanup runs before the effects of whatever a command opened, so a
  // command that moves focus into its own view still wins.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveId(null);
    }
  }, [open]);

  useEffect(() => {
    if (!active) return;
    document
      .getElementById(`${listId}-${active.id}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, listId]);

  if (!open) return null;

  const accent = ACCENT[mode];

  const run = (command: (typeof flat)[number]) => {
    setRecentIds((ids) =>
      [command.id, ...ids.filter((id) => id !== command.id)].slice(
        0,
        RECENT_LIMIT,
      ),
    );
    command.execute();
    onClose();
  };

  const move = (step: number) => {
    if (flat.length === 0) return;
    const index = active ? flat.indexOf(active) : 0;
    setActiveId(flat[(index + step + flat.length) % flat.length].id);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (
      event.key === "Escape" ||
      ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")
    ) {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home" && flat.length) {
      event.preventDefault();
      setActiveId(flat[0].id);
    } else if (event.key === "End" && flat.length) {
      event.preventDefault();
      setActiveId(flat[flat.length - 1].id);
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      run(active);
    } else if (event.key === "Tab") {
      // One field and a list driven from it: focus has nowhere else to go.
      event.preventDefault();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1200] bg-black/40 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        data-mode={mode}
        className={`mx-auto mt-[12vh] w-full max-w-[45rem] overflow-hidden rounded-2xl border bg-observatory-panel shadow-2xl ${accent.frame}`}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center border-b border-white/10">
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={
              active ? `${listId}-${active.id}` : undefined
            }
            aria-autocomplete="list"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveId(null);
            }}
            aria-label="Search actions"
            placeholder="Search the observatory..."
            className="min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-sm text-observatory-ink outline-none placeholder:text-observatory-muted"
          />
          <kbd className="mr-3 rounded border border-white/10 px-1.5 font-mono text-[10px] text-observatory-muted">
            ESC
          </kbd>
        </div>

        <div
          id={listId}
          role="listbox"
          aria-label="Actions"
          className="max-h-[min(20rem,50dvh)] overflow-y-auto p-2"
        >
          {flat.length === 0 ? (
            <p
              role="status"
              className="px-3 py-4 font-mono text-xs text-observatory-muted"
            >
              {EMPTY[mode]}
            </p>
          ) : (
            sections.map((section) => (
              <div
                key={section.key}
                role="group"
                aria-labelledby={`${listId}-${section.key}`}
              >
                <p
                  id={`${listId}-${section.key}`}
                  className={`px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-wider ${accent.text}`}
                >
                  {section.title}
                </p>
                {section.commands.map((command) => (
                  <div
                    key={command.id}
                    id={`${listId}-${command.id}`}
                    role="option"
                    aria-selected={command === active}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 ${command === active ? accent.active : "hover:bg-white/5"}`}
                    onMouseMove={() => setActiveId(command.id)}
                    onClick={() => run(command)}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 rounded border px-1 font-mono text-[10px] ${accent.badge}`}
                    >
                      {GROUP_LABEL[commandGroup(command.id)].badge}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-observatory-ink">
                        {command.label}
                      </span>
                      {command.description ? (
                        <span className="mt-0.5 block text-xs text-observatory-muted">
                          {command.description}
                        </span>
                      ) : null}
                    </span>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2 font-mono text-[10px] text-observatory-muted">
          <span>{footerCount(mode, commands.length)}</span>
          <span className="hidden sm:inline">
            ↑↓ navigate · ↵ select · esc close
          </span>
        </div>
      </div>
    </div>
  );
}
