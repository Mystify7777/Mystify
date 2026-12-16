import { returnToEntry } from "@/components/shell/return-to-entry";
import {
  clearVisitorStorage,
  resetVisitorMemory,
  type ClearReport,
} from "@/components/shell/visitor-data";

/**
 * The visitor's explicit "Reset Observatory": forget everything this site
 * remembers about them, then enter it again as a first-time visitor.
 *
 * Memory first, storage last, then a fresh load. Storage goes last so that
 * nothing reacting to the in-memory reset can write an old value back before
 * the page is replaced.
 *
 * Only ever called from the visitor's confirmation. Never from a mode switch,
 * navigation or reload.
 */
export function resetObservatory(): ClearReport {
  resetVisitorMemory();
  const report = clearVisitorStorage();
  returnToEntry();
  return report;
}
