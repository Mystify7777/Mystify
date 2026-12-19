import { SHARED_APP_ACCESS, defineApp } from "@/components/shell/apps/contract";
import { TRASH_NAMES } from "@/features/trash/model";
import { TrashApp } from "@/features/trash/trash-app";

/**
 * The dock's Trash, mounted through `components/shell/apps/app-registry.ts`.
 * The dock label stays "Trash"; the window and the palette command use each
 * mode's own name for it (Recycle Bin, Archive Vault, Null Container).
 */
export const trashApp = defineApp({
  id: "trash",
  title: "Trash",
  titles: TRASH_NAMES,
  description: "Retired work, kept on record with the reason it was retired.",
  keywords: ["archive", "retired", "recycle", "vault", "null", "container"],
  access: SHARED_APP_ACCESS,
  component: TrashApp,
});
