/**
 * The "sudo rm -rf" easter egg. It is theatre and nothing else: a Terminal
 * command that plays a fake deletion, then leaves a minimal recovery screen.
 *
 * Nothing here runs a command, reads or removes a file, or touches any
 * storage except its own single flag. The flag decides which screen is shown
 * and nothing about the visitor, the portfolio or any other saved choice is
 * changed, so "regret-reset" only has to lower the flag.
 */

/** Set while the Observatory is shown as deleted. Survives reloads and tabs. */
export const SIMULATED_DELETION_KEY = "observatory.simulatedDeletion";

export const DELETION_CHANGE_EVENT = "observatory:deletion-change";

/** The exact line the deleted screen opens on. */
export const DELETED_MESSAGE = "Observatory deleted! Regret it? You can reset.";
/** The only thing `help` says once deleted. */
export const DELETED_HELP =
  "I can't help you anymore, If you regret, you can reset.";
export const RESET_COMMAND = "regret-reset";
const UNAVAILABLE = "Unavailable. Observatory deleted.";

/** What the fake deletion prints, in order. Purely decorative. */
export const DELETION_LINES: readonly string[] = [
  "[sudo] password for observer: ********",
  "rm: descend into write-protected directory '/observatory'? y",
  "removed '/observatory/shell/dock'",
  "removed '/observatory/shell/windows'",
  "removed '/observatory/modes/recruiter'",
  "removed '/observatory/modes/explorer'",
  "removed '/observatory/modes/engineer'",
  "removed '/observatory/engine-room'",
  "removed '/observatory/projects'",
  "removed '/observatory/credentials'",
  "removed '/observatory/lab'",
  "removed '/observatory'",
  "You just can't be happy with what you had, can you?",
  "Observatory deleted.",
  "Happy now?"
];

/** Only this, in any capitals or spacing; the trailing "/" is the classic form. */
export function isDeletionCommand(input: string): boolean {
  const words = input.trim().toLowerCase().split(/\s+/).join(" ");
  return words === "sudo rm -rf" || words === "sudo rm -rf /";
}

// If storage is blocked the deleted screen still works for this visit.
let memory = false;

export function isSimulatedDeletion(): boolean {
  try {
    return (
      window.localStorage.getItem(SIMULATED_DELETION_KEY) === "1" || memory
    );
  } catch {
    return memory;
  }
}

function announce() {
  window.dispatchEvent(new Event(DELETION_CHANGE_EVENT));
}

export function setSimulatedDeletion() {
  memory = true;
  try {
    window.localStorage.setItem(SIMULATED_DELETION_KEY, "1");
  } catch {
    // Best effort: see `memory`.
  }
  announce();
}

/** Lowers the flag. Removes this one key and no other. */
export function clearSimulatedDeletion() {
  memory = false;
  try {
    window.localStorage.removeItem(SIMULATED_DELETION_KEY);
  } catch {
    // Nothing to forget if storage is blocked.
  }
  announce();
}

export interface RecoveryResult {
  lines: string[];
  /** The visitor asked to restore the Observatory. */
  reset?: boolean;
}

/**
 * The only commands once deleted. Nothing else runs, including the command
 * that deleted it.
 */
export function runRecoveryCommand(input: string): RecoveryResult {
  const word = input.trim().toLowerCase();
  if (!word) return { lines: [] };
  if (word === "help") return { lines: [DELETED_HELP] };
  if (word === RESET_COMMAND) return { lines: ["Restoring..."], reset: true };
  return { lines: [UNAVAILABLE] };
}

/** The system setting, or the visitor's own choice in the shell. */
export function prefersReducedMotion(): boolean {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true ||
    document.documentElement.dataset.motion === "reduced"
  );
}
