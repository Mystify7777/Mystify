import type { ModuleMap } from "../types";

/**
 * Links come from `scripts/module-imports.mjs`, run on a checkout of HaloTask
 * Pro at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> halotasks-client/src/offline
 *
 * The script follows runtime imports and re-exports between files of this
 * folder (named, default, namespace, side-effect and `export *`), and stops
 * with an error on anything it cannot follow. Type-only
 * imports (`import type`) are left out: they are erased when the code is
 * built, and counting them would make some modules appear to depend on each
 * other in both directions.
 *
 * Five more files in the folder are left out because no other file of the
 * folder imports them (the screens and hooks do): mutationValidation,
 * network, queueSignal, rejections and syncState.
 *
 * Descriptions are written from reading each file at that revision.
 * Re-run both before changing the revision.
 */
export const halotaskOfflineMap: ModuleMap = {
  projectId: "halotask",
  scope: "the offline sync layer",
  folder: "halotasks-client/src/offline",
  revision: "a86b6bc4bd4a9db72c4297662c78f7a52db22652",
  modules: [
    {
      id: "queueProcessor",
      file: "queueProcessor.ts",
      description:
        "Walks the saved queue and sends each change to the server. Failures that may pass are kept for a retry; a permanent refusal (most 4xx) is dropped and reported.",
    },
    {
      id: "cache",
      file: "cache.ts",
      description:
        "Reads and writes the cached task list and the cached sign-in user for the current account.",
    },
    {
      id: "history",
      file: "history.ts",
      description:
        "Keeps seven days of completed-task history on the device and reconciles it with the server.",
    },
    {
      id: "batchTransport",
      file: "batchTransport.ts",
      description:
        "Sends queued changes to the server in batches and hands each entry its own answer.",
    },
    {
      id: "completionEvents",
      file: "completionEvents.ts",
      description:
        "Builds completed and re-opened events for a task and queues them.",
    },
    {
      id: "localMutations",
      file: "localMutations.ts",
      description:
        "Saves a change and its queue entry in one IndexedDB transaction, so the two always agree.",
    },
    {
      id: "batchProtocol",
      file: "batchProtocol.ts",
      description: "The shapes and limits of a batch request and its results.",
    },
    {
      id: "deliveryErrors",
      file: "deliveryErrors.ts",
      description:
        "Decides whether a failed request is permanent, so the entry is dropped, or worth retrying.",
    },
    {
      id: "syncQueue",
      file: "syncQueue.ts",
      description:
        "Stores the queue of unsent changes for each account and merges edits into it.",
    },
    {
      id: "queueActions",
      file: "queueActions.ts",
      description:
        "The rules for adding a change to the queue: how later edits merge into earlier entries.",
    },
    {
      id: "taskReconcile",
      file: "taskReconcile.ts",
      description:
        "Pure functions that decide how a server answer is applied to the stored tasks.",
    },
    {
      id: "taskList",
      file: "taskList.ts",
      description:
        "Reads and writes the stored task list, and only for the account that owns it.",
    },
    {
      id: "conflicts",
      file: "conflicts.ts",
      description:
        "Records what a field held when editing began, so the server can report a conflict instead of overwriting.",
    },
    {
      id: "storeLock",
      file: "storeLock.ts",
      description:
        "The one lock that every read-modify-write of the offline store goes through.",
    },
    {
      id: "db",
      file: "db.ts",
      description:
        "Opens the IndexedDB database and exposes simple get and set calls.",
    },
  ],
  links: [
    { from: "batchTransport", to: "deliveryErrors" },
    { from: "batchTransport", to: "conflicts" },
    { from: "batchTransport", to: "batchProtocol" },
    { from: "cache", to: "db" },
    { from: "cache", to: "storeLock" },
    { from: "cache", to: "taskList" },
    { from: "completionEvents", to: "syncQueue" },
    { from: "history", to: "db" },
    { from: "localMutations", to: "db" },
    { from: "localMutations", to: "queueActions" },
    { from: "localMutations", to: "syncQueue" },
    { from: "localMutations", to: "storeLock" },
    { from: "localMutations", to: "taskList" },
    { from: "localMutations", to: "taskReconcile" },
    { from: "localMutations", to: "conflicts" },
    { from: "queueActions", to: "conflicts" },
    { from: "queueProcessor", to: "deliveryErrors" },
    { from: "queueProcessor", to: "completionEvents" },
    { from: "queueProcessor", to: "syncQueue" },
    { from: "queueProcessor", to: "localMutations" },
    { from: "queueProcessor", to: "taskReconcile" },
    { from: "queueProcessor", to: "queueActions" },
    { from: "queueProcessor", to: "batchTransport" },
    { from: "queueProcessor", to: "conflicts" },
    { from: "syncQueue", to: "db" },
    { from: "syncQueue", to: "queueActions" },
    { from: "syncQueue", to: "conflicts" },
    { from: "syncQueue", to: "storeLock" },
    { from: "syncQueue", to: "taskList" },
    { from: "syncQueue", to: "taskReconcile" },
    { from: "taskList", to: "db" },
    { from: "taskList", to: "storeLock" },
  ],
};
