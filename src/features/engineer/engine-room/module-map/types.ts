import type { RegistryId } from "@/data/registry/types";

export interface ModuleNode {
  /** Stable key, also the file's name without its extension. */
  id: string;
  /** The file, relative to the map's folder. */
  file: string;
  /** What to call it when the file name says too little, such as `index.ts` standing for a package. */
  label?: string;
  /** One sentence on what the module is for, kept to what its code does. */
  description: string;
}

/** `from` uses `to`. */
export interface ModuleLink {
  from: string;
  to: string;
  /** Files the import passes through when `to` is reached by re-export. */
  via?: string[];
}

/**
 * The files of one folder of a project's repository and which of them use
 * which, read from their imports at one revision.
 */
export interface ModuleMap {
  projectId: RegistryId;
  /** Names this map when a project has more than one (the first is the overview). */
  tab?: string;
  /** What each module is, for the caption. Defaults to "file". */
  unit?: string;
  /** What the folder is, for the caption. */
  scope: string;
  /** Repository path of the folder; empty when the files are given from the repository root. */
  folder: string;
  revision: string;
  /** Within a column of the layout, modules keep this order. Group related ones. */
  modules: ModuleNode[];
  links: ModuleLink[];
}
